-- =============================================================================
-- 🛡️ BLINDAJE ANTI-CHEAT v2 — ESTADIOS VIRTUALES (Supabase / PostgreSQL)
-- =============================================================================
-- Mejoras respecto a v1:
-- 1. Eleva techo de ventana XP (120k/60s, 250k/10m) para no recortar premios
--    semanales #1 legítimos en niveles altos ni fusiones offline Guest->Google.
-- 2. Agrega ventana móvil de velocidad para Puntos de Habilidad (SP):
--    máx +60 SP cada 10 minutos (resuelve el bucle infinito +100 SP por upsert
--    y cubre el caso donde OLD.datos_juego aún no tenía puntosHabilidad).
-- 3. Valida `mejorasJugadores`: cada mejora acotada a 0..49 y máx +25 niveles
--    totales por upsert (impide inflar todo el plantel a 99 GRL de un golpe).
-- 4. Preserva el bypass crítico en BEFORE INSERT cuando el `id_usuario` ya
--    existe (UPSERT `ON CONFLICT DO UPDATE`) para jamás recortar veteranos.
-- =============================================================================

BEGIN;

CREATE OR REPLACE FUNCTION public.ev_validar_perfil_anticheat()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public
AS $$
DECLARE
    v_now_epoch bigint := FLOOR(EXTRACT(EPOCH FROM now()))::bigint;
    v_xp bigint;
    v_old_xp bigint;
    v_delta_xp bigint;
    v_m_ts bigint;
    v_m_xp bigint;
    v_w_ts bigint;
    v_w_xp bigint;
    v_permitido_m bigint;
    v_permitido_w bigint;
    v_delta_ok bigint;
    v_sp bigint;
    v_old_sp bigint;
    v_delta_sp bigint;
    v_sp_ts bigint;
    v_sp_g bigint;
    v_sp_ok bigint;
    v_old_cap bigint;
    v_new_cap bigint;
    v_dj jsonb;
    v_old_dj jsonb;
    v_clave text;
    v_val numeric;
    v_mej_key text;
    v_mej_new int;
    v_mej_old int;
    v_mej_delta_total int := 0;
    v_mej_san jsonb := '{}'::jsonb;
BEGIN
    -- Jamás tocar filas técnicas de Desafíos 24hs ni Salas Privadas 1v1
    IF NEW.id_usuario LIKE 'desafio_%' OR NEW.id_usuario LIKE 'sala_priv_%' THEN
        RETURN NEW;
    END IF;

    -- Impedir falsificar el timestamp desde el cliente
    NEW.updated_at := now();

    v_xp := GREATEST(0, COALESCE(NEW.experiencia, 0)::bigint);

    IF TG_OP = 'INSERT' THEN
        -- CRÍTICO (PostgreSQL UPSERT): si el usuario YA existe, dejar pasar al BEFORE UPDATE
        IF EXISTS (SELECT 1 FROM public.perfiles WHERE id_usuario = NEW.id_usuario) THEN
            RETURN NEW;
        END IF;

        -- Cuenta genuinamente nueva (permite fusión inicial Guest->Google hasta 120k XP)
        v_xp := LEAST(v_xp, 120000);
        v_m_ts := v_now_epoch;
        v_m_xp := v_xp;
        v_w_ts := v_now_epoch;
        v_w_xp := v_xp;
        v_sp_ts := v_now_epoch;
        v_sp_g := 0;
    ELSIF TG_OP = 'UPDATE' THEN
        v_old_dj := CASE
            WHEN OLD.datos_juego IS NOT NULL AND jsonb_typeof(OLD.datos_juego) = 'object'
            THEN OLD.datos_juego
            ELSE '{}'::jsonb
        END;

        v_old_xp := GREATEST(
            0,
            COALESCE(OLD.experiencia, 0)::bigint,
            CASE
                WHEN jsonb_typeof(v_old_dj -> 'xpTotal') = 'number'
                THEN FLOOR((v_old_dj ->> 'xpTotal')::numeric)::bigint
                ELSE 0
            END
        );

        -- Ventanas móviles confiables (leídas SOLO de OLD):
        --   * 1 minuto (60s): máx 120.000 XP (cubre Premio Semanal #1 alto + Leyenda)
        --   * 10 minutos (600s): máx 250.000 XP (frena autoclickers sostenidos)
        v_m_ts := CASE WHEN jsonb_typeof(v_old_dj -> '_ac_m_ts') = 'number' THEN FLOOR((v_old_dj ->> '_ac_m_ts')::numeric)::bigint ELSE 0 END;
        v_m_xp := CASE WHEN jsonb_typeof(v_old_dj -> '_ac_m_xp') = 'number' THEN GREATEST(0, FLOOR((v_old_dj ->> '_ac_m_xp')::numeric)::bigint) ELSE 0 END;
        IF v_now_epoch - v_m_ts >= 60 THEN
            v_m_ts := v_now_epoch;
            v_m_xp := 0;
        END IF;

        v_w_ts := CASE WHEN jsonb_typeof(v_old_dj -> '_ac_w_ts') = 'number' THEN FLOOR((v_old_dj ->> '_ac_w_ts')::numeric)::bigint ELSE 0 END;
        v_w_xp := CASE WHEN jsonb_typeof(v_old_dj -> '_ac_w_xp') = 'number' THEN GREATEST(0, FLOOR((v_old_dj ->> '_ac_w_xp')::numeric)::bigint) ELSE 0 END;
        IF v_now_epoch - v_w_ts >= 600 THEN
            v_w_ts := v_now_epoch;
            v_w_xp := 0;
        END IF;

        v_delta_xp := v_xp - v_old_xp;
        IF v_delta_xp <= 0 THEN
            v_xp := v_old_xp;
        ELSE
            IF v_delta_xp > 120000 THEN
                v_delta_ok := 0;
            ELSE
                v_permitido_m := GREATEST(0, 120000 - v_m_xp);
                v_permitido_w := GREATEST(0, 250000 - v_w_xp);
                v_delta_ok := LEAST(v_delta_xp, v_permitido_m, v_permitido_w);
            END IF;
            v_xp := v_old_xp + v_delta_ok;
            v_m_xp := v_m_xp + v_delta_ok;
            v_w_xp := v_w_xp + v_delta_ok;
        END IF;

        -- Ventana móvil de SP (máx +60 SP cada 10 minutos)
        v_sp_ts := CASE WHEN jsonb_typeof(v_old_dj -> '_ac_sp_ts') = 'number' THEN FLOOR((v_old_dj ->> '_ac_sp_ts')::numeric)::bigint ELSE 0 END;
        v_sp_g := CASE WHEN jsonb_typeof(v_old_dj -> '_ac_sp_g') = 'number' THEN GREATEST(0, FLOOR((v_old_dj ->> '_ac_sp_g')::numeric)::bigint) ELSE 0 END;
        IF v_now_epoch - v_sp_ts >= 600 THEN
            v_sp_ts := v_now_epoch;
            v_sp_g := 0;
        END IF;
    END IF;

    v_xp := LEAST(v_xp, 50000000);
    NEW.experiencia := v_xp;

    IF NEW.datos_juego IS NOT NULL AND jsonb_typeof(NEW.datos_juego) = 'object' THEN
        v_dj := NEW.datos_juego;

        IF jsonb_typeof(v_dj -> 'xpTotal') = 'number' THEN
            IF ((v_dj ->> 'xpTotal')::numeric) <> v_xp THEN
                v_dj := jsonb_set(v_dj, '{xpTotal}', to_jsonb(v_xp), true);
            END IF;
        END IF;

        v_dj := jsonb_set(v_dj, '{_ac_m_ts}', to_jsonb(v_m_ts), true);
        v_dj := jsonb_set(v_dj, '{_ac_m_xp}', to_jsonb(v_m_xp), true);
        v_dj := jsonb_set(v_dj, '{_ac_w_ts}', to_jsonb(v_w_ts), true);
        v_dj := jsonb_set(v_dj, '{_ac_w_xp}', to_jsonb(v_w_xp), true);

        -- Tope real de puntajes máximos de StadiumGuessr (0..25000)
        FOREACH v_clave IN ARRAY ARRAY['maxScore', 'maxScore_facil', 'maxScore_medio', 'maxScore_dificil'] LOOP
            IF jsonb_typeof(v_dj -> v_clave) = 'number' THEN
                v_val := (v_dj ->> v_clave)::numeric;
                IF v_val > 25000 THEN
                    v_dj := jsonb_set(v_dj, ARRAY[v_clave], to_jsonb(25000), true);
                ELSIF v_val < 0 THEN
                    v_dj := jsonb_set(v_dj, ARRAY[v_clave], to_jsonb(0), true);
                END IF;
            END IF;
        END LOOP;

        -- Freno de farmeo de contador `partidas_capacidad` (+3 máx por guardado)
        IF TG_OP = 'UPDATE' AND jsonb_typeof(v_dj -> 'partidas_capacidad') = 'number' THEN
            v_new_cap := GREATEST(0, FLOOR((v_dj ->> 'partidas_capacidad')::numeric)::bigint);
            v_old_cap := CASE WHEN jsonb_typeof(v_old_dj -> 'partidas_capacidad') = 'number' THEN GREATEST(0, FLOOR((v_old_dj ->> 'partidas_capacidad')::numeric)::bigint) ELSE 0 END;
            IF v_new_cap - v_old_cap > 3 THEN
                v_dj := jsonb_set(v_dj, '{partidas_capacidad}', to_jsonb(v_old_cap + 1), true);
            END IF;
        END IF;

        -- Blindaje con ventana de velocidad para Puntos de Habilidad (SP)
        IF jsonb_typeof(v_dj -> 'puntosHabilidad') = 'number' THEN
            v_sp := GREATEST(0, FLOOR((v_dj ->> 'puntosHabilidad')::numeric)::bigint);
            IF TG_OP = 'INSERT' THEN
                v_sp := LEAST(v_sp, 100);
                v_sp_g := v_sp;
            ELSIF TG_OP = 'UPDATE' THEN
                v_old_sp := CASE
                    WHEN jsonb_typeof(v_old_dj -> 'puntosHabilidad') = 'number'
                    THEN GREATEST(0, FLOOR((v_old_dj ->> 'puntosHabilidad')::numeric)::bigint)
                    ELSE 0
                END;
                v_delta_sp := v_sp - v_old_sp;
                IF v_delta_sp > 0 THEN
                    IF v_delta_sp > 35 THEN
                        v_sp_ok := 0;
                    ELSE
                        v_sp_ok := LEAST(v_delta_sp, GREATEST(0, 60 - v_sp_g));
                    END IF;
                    v_sp := v_old_sp + v_sp_ok;
                    v_sp_g := v_sp_g + v_sp_ok;
                END IF;
            END IF;
            v_dj := jsonb_set(v_dj, '{puntosHabilidad}', to_jsonb(v_sp), true);
        END IF;

        v_dj := jsonb_set(v_dj, '{_ac_sp_ts}', to_jsonb(v_sp_ts), true);
        v_dj := jsonb_set(v_dj, '{_ac_sp_g}', to_jsonb(v_sp_g), true);

        -- Saneamiento de `mejorasJugadores` (0..49 por carta y máx +25 niveles totales por guardado en UPDATE)
        IF jsonb_typeof(v_dj -> 'mejorasJugadores') = 'object' THEN
            FOR v_mej_key IN SELECT jsonb_object_keys(v_dj -> 'mejorasJugadores') LOOP
                IF jsonb_typeof((v_dj -> 'mejorasJugadores') -> v_mej_key) = 'number' THEN
                    v_mej_new := LEAST(49, GREATEST(0, FLOOR(((v_dj -> 'mejorasJugadores') ->> v_mej_key)::numeric)::int));
                    IF TG_OP = 'UPDATE' AND jsonb_typeof(v_old_dj -> 'mejorasJugadores') = 'object'
                       AND jsonb_typeof((v_old_dj -> 'mejorasJugadores') -> v_mej_key) = 'number' THEN
                        v_mej_old := LEAST(49, GREATEST(0, FLOOR(((v_old_dj -> 'mejorasJugadores') ->> v_mej_key)::numeric)::int));
                    ELSE
                        v_mej_old := 0;
                    END IF;
                    IF TG_OP = 'UPDATE' AND v_mej_new > v_mej_old THEN
                        v_mej_delta_total := v_mej_delta_total + (v_mej_new - v_mej_old);
                    END IF;
                    v_mej_san := jsonb_set(v_mej_san, ARRAY[v_mej_key], to_jsonb(v_mej_new), true);
                END IF;
            END LOOP;

            IF TG_OP = 'UPDATE' AND v_mej_delta_total > 25 AND jsonb_typeof(v_old_dj -> 'mejorasJugadores') = 'object' THEN
                v_dj := jsonb_set(v_dj, '{mejorasJugadores}', v_old_dj -> 'mejorasJugadores', true);
            ELSE
                v_dj := jsonb_set(v_dj, '{mejorasJugadores}', v_mej_san, true);
            END IF;
        END IF;

        NEW.datos_juego := v_dj;
    END IF;

    RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_perfiles_anticheat ON public.perfiles;
CREATE TRIGGER trg_perfiles_anticheat
    BEFORE INSERT OR UPDATE ON public.perfiles
    FOR EACH ROW
    EXECUTE FUNCTION public.ev_validar_perfil_anticheat();

COMMIT;
