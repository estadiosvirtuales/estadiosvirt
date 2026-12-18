-- ============================================================================
-- 🛡️ ESTADIOSVIRTUALES.COM — BLINDAJE ANTI-CHEAT v1 (IDEMPOTENTE / CERO DOWNTIME)
-- ============================================================================
-- Ejecutar UNA SOLA VEZ en Supabase -> SQL Editor -> Run
-- DESPUÉS de haber publicado los cambios del frontend en GitHub Pages.
--
-- Qué protege este script sin afectar ninguna partida real ni registros previos:
--   1. Sesiones verificadas en servidor (`sesiones_partida`): el cliente ya no
--      envía puntajes en StadiumGuessr (Solo, Reto Diario ni 1v1 de Liga).
--      Postgres valida las 5 rondas, calcula Haversine y escribe el total real.
--   2. Bloquea `INSERT / UPDATE / DELETE` directos desde consola en `ranking`
--      (conservando intactas las lecturas públicas y todos los RPC legítimos).
--   3. Restringe `registrar_record_partida` únicamente a Desafío de Orden
--      (`capacidad` / `antiguedad`, máx. 12.400 pts).
--   4. Agrega `fichar_miembro_liga` para crear/unirse a Ligas de Amigos con 0 pts
--      sin requerir permisos directos de escritura en `ranking`.
--   5. Agrega trigger silencioso en `perfiles` que frena saltos imposibles de XP,
--      SP o `maxScore` sin cortar nunca el guardado de jugadores reales ni tocar
--      filas de Desafíos 24hs (`desafio_%`) ni Salas Privadas (`sala_priv_%`).
-- ============================================================================

BEGIN;

-- ----------------------------------------------------------------------------
-- 1. TABLA PRIVADA DE SESIONES DE PARTIDA (SOLO ACCESIBLE POR RPC DEL SERVIDOR)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.sesiones_partida (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    modo text NOT NULL,
    estadios jsonb NOT NULL,
    rondas jsonb NOT NULL DEFAULT '{}'::jsonb,
    total_calculado integer NOT NULL DEFAULT 0,
    creada_en timestamptz NOT NULL DEFAULT now(),
    ultima_ronda_en timestamptz,
    finalizada boolean NOT NULL DEFAULT false
);

CREATE INDEX IF NOT EXISTS idx_sesiones_partida_creada_en
    ON public.sesiones_partida (creada_en);

ALTER TABLE public.sesiones_partida ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.sesiones_partida FROM PUBLIC, anon, authenticated;

-- ----------------------------------------------------------------------------
-- 2. HELPER INTERNO PARA GUARDAR RÉCORD EN `ranking` (PRIVADO DEL SERVIDOR)
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public._ev_upsert_ranking_interno(
    p_nombre text,
    p_puntaje integer,
    p_email text,
    p_juego text
)
RETURNS text
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_nombre text := left(trim(COALESCE(p_nombre, '')), 24);
    v_email text := NULLIF(left(trim(COALESCE(p_email, '')), 120), '');
    v_juego text := trim(COALESCE(p_juego, ''));
    v_puntaje integer := GREATEST(0, COALESCE(p_puntaje, 0));
    v_existente record;
BEGIN
    IF v_nombre = '' OR v_juego = '' THEN
        RETURN 'invalido';
    END IF;

    SELECT id, puntaje
    INTO v_existente
    FROM public.ranking
    WHERE juego = v_juego
      AND lower(trim(nombre)) = lower(v_nombre)
    ORDER BY puntaje DESC, id ASC
    LIMIT 1;

    IF FOUND THEN
        -- En Reto Diario solo se registra el primer intento válido del día
        IF v_juego LIKE 'diario_%' AND COALESCE(v_existente.puntaje, 0) > 0 THEN
            RETURN 'ya_registrado';
        END IF;

        IF v_puntaje > COALESCE(v_existente.puntaje, 0) THEN
            UPDATE public.ranking
            SET puntaje = v_puntaje,
                email = COALESCE(v_email, email),
                created_at = now()
            WHERE id = v_existente.id;
            RETURN 'actualizado';
        END IF;

        RETURN 'sin_cambios';
    END IF;

    INSERT INTO public.ranking (nombre, puntaje, email, juego)
    VALUES (v_nombre, v_puntaje, v_email, v_juego);

    RETURN 'insertado';
END;
$$;

REVOKE ALL ON FUNCTION public._ev_upsert_ranking_interno(text, integer, text, text) FROM PUBLIC, anon, authenticated;

-- ----------------------------------------------------------------------------
-- 3. RPC: INICIAR SESIÓN VERIFICADA DE STADIUMGUESSR (5 ESTADIOS)
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.iniciar_sesion_guessr(
    p_modo text,
    p_estadios text[]
)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_modo text := trim(COALESCE(p_modo, ''));
    v_estadios_limpios text[];
    v_estadio text;
    v_distintos integer;
    v_existe boolean;
    v_id uuid;
BEGIN
    -- Limpieza liviana de sesiones vencidas (> 24 horas)
    DELETE FROM public.sesiones_partida
    WHERE creada_en < now() - interval '24 hours';

    -- Validar modo permitido
    IF NOT (
        v_modo IN ('guessr_facil', 'guessr_medio', 'guessr_dificil', 'versus')
        OR v_modo ~ '^diario_[0-9]{4}-[0-9]{2}-[0-9]{2}$'
        OR (v_modo LIKE 'duelo_%' AND length(v_modo) BETWEEN 7 AND 80)
    ) THEN
        RAISE EXCEPTION 'Modo de sesión no permitido';
    END IF;

    -- Deben ser exactamente 5 estadios
    IF p_estadios IS NULL OR array_length(p_estadios, 1) IS DISTINCT FROM 5 THEN
        RAISE EXCEPTION 'La sesión debe contener exactamente 5 estadios';
    END IF;

    v_estadios_limpios := ARRAY(
        SELECT trim(COALESCE(e, ''))
        FROM unnest(p_estadios) WITH ORDINALITY AS t(e, ord)
        ORDER BY ord
    );

    -- Validar que todos existan en estadios_catalogo con coordenadas válidas
    FOREACH v_estadio IN ARRAY v_estadios_limpios LOOP
        IF v_estadio = '' THEN
            RAISE EXCEPTION 'Nombre de estadio vacío';
        END IF;

        SELECT EXISTS (
            SELECT 1
            FROM public.estadios_catalogo
            WHERE lower(trim(estadio)) = lower(v_estadio)
              AND COALESCE(trim(latitud::text), '') <> ''
              AND COALESCE(trim(longitud::text), '') <> ''
        ) INTO v_existe;

        IF NOT v_existe THEN
            RAISE EXCEPTION 'Estadio no encontrado en catálogo: %', v_estadio;
        END IF;
    END LOOP;

    -- Evitar partidas truchas con el mismo estadio repetido 5 veces
    SELECT count(DISTINCT lower(e)) INTO v_distintos
    FROM unnest(v_estadios_limpios) AS e;

    IF v_modo IN ('guessr_facil', 'guessr_medio', 'guessr_dificil') AND v_distintos < 5 THEN
        RAISE EXCEPTION 'Los 5 estadios del modo individual deben ser distintos';
    ELSIF v_distintos < 4 THEN
        RAISE EXCEPTION 'Cantidad insuficiente de estadios distintos';
    END IF;

    INSERT INTO public.sesiones_partida (modo, estadios)
    VALUES (v_modo, to_jsonb(v_estadios_limpios))
    RETURNING id INTO v_id;

    RETURN v_id;
END;
$$;

REVOKE ALL ON FUNCTION public.iniciar_sesion_guessr(text, text[]) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.iniciar_sesion_guessr(text, text[]) TO anon, authenticated;

-- ----------------------------------------------------------------------------
-- 4. RPC: REGISTRAR Y PUNTUAR UN TIRO EN SERVIDOR (RONDA 1..5)
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.registrar_tiro_sesion(
    p_sesion_id uuid,
    p_ronda integer,
    p_lat double precision,
    p_lng double precision
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_sesion public.sesiones_partida%ROWTYPE;
    v_estadio text;
    v_lat_real double precision;
    v_lng_real double precision;
    v_dlat double precision;
    v_dlng double precision;
    v_a double precision;
    v_dist double precision;
    v_pts integer;
    v_rondas_nuevo jsonb;
    v_total integer;
    v_ronda_prev jsonb;
BEGIN
    IF p_sesion_id IS NULL OR p_ronda IS NULL OR p_ronda < 1 OR p_ronda > 5 THEN
        RETURN jsonb_build_object('ok', false, 'error', 'parametros_invalidos');
    END IF;

    IF p_lat IS NULL OR p_lng IS NULL OR p_lat < -90 OR p_lat > 90 OR p_lng < -180 OR p_lng > 180 THEN
        RETURN jsonb_build_object('ok', false, 'error', 'coordenadas_invalidas');
    END IF;

    SELECT *
    INTO v_sesion
    FROM public.sesiones_partida
    WHERE id = p_sesion_id
    FOR UPDATE;

    IF NOT FOUND OR v_sesion.finalizada OR v_sesion.creada_en < now() - interval '3 hours' THEN
        RETURN jsonb_build_object('ok', false, 'error', 'sesion_invalida');
    END IF;

    v_estadio := v_sesion.estadios ->> (p_ronda - 1);
    IF v_estadio IS NULL OR trim(v_estadio) = '' THEN
        RETURN jsonb_build_object('ok', false, 'error', 'estadio_invalido');
    END IF;

    SELECT
        REPLACE(TRIM(latitud::text), ',', '.')::double precision,
        REPLACE(TRIM(longitud::text), ',', '.')::double precision
    INTO v_lat_real, v_lng_real
    FROM public.estadios_catalogo
    WHERE lower(trim(estadio)) = lower(trim(v_estadio))
      AND COALESCE(TRIM(latitud::text), '') <> ''
      AND COALESCE(TRIM(longitud::text), '') <> ''
    LIMIT 1;

    IF v_lat_real IS NULL OR v_lng_real IS NULL THEN
        RETURN jsonb_build_object('ok', false, 'error', 'estadio_sin_coords');
    END IF;

    -- Idempotencia anti-reroll: si la ronda ya fue puntuada, devuelve el resultado original sin sobrescribir
    IF v_sesion.rondas ? p_ronda::text THEN
        v_ronda_prev := v_sesion.rondas -> p_ronda::text;
        RETURN jsonb_build_object(
            'ok', true,
            'repetido', true,
            'puntos', COALESCE((v_ronda_prev ->> 'pts')::integer, 0),
            'distancia', COALESCE((v_ronda_prev ->> 'dist')::double precision, 0),
            'lat_real', v_lat_real,
            'lng_real', v_lng_real,
            'total_acumulado', v_sesion.total_calculado
        );
    END IF;

    -- Fórmula Haversine exacta (R = 6371 km, idéntica a js/guessr.js)
    v_dlat := radians(v_lat_real - p_lat);
    v_dlng := radians(v_lng_real - p_lng);
    v_a := power(sin(v_dlat / 2.0), 2)
         + cos(radians(p_lat)) * cos(radians(v_lat_real)) * power(sin(v_dlng / 2.0), 2);
    v_a := LEAST(1.0, GREATEST(0.0, v_a));
    v_dist := 6371.0 * 2.0 * atan2(sqrt(v_a), sqrt(1.0 - v_a));

    IF p_lat = 0 AND p_lng = 0 THEN
        v_pts := 0;
    ELSE
        v_pts := LEAST(5000, GREATEST(0, ROUND(5000.0 * EXP(-v_dist / 1200.0))::integer));
    END IF;

    v_rondas_nuevo := v_sesion.rondas || jsonb_build_object(
        p_ronda::text,
        jsonb_build_object(
            'pts', v_pts,
            'dist', ROUND(v_dist::numeric, 3)
        )
    );

    SELECT COALESCE(SUM((val ->> 'pts')::integer), 0)
    INTO v_total
    FROM jsonb_each(v_rondas_nuevo) AS kv(k, val);

    v_total := LEAST(25000, GREATEST(0, v_total));

    UPDATE public.sesiones_partida
    SET rondas = v_rondas_nuevo,
        total_calculado = v_total,
        ultima_ronda_en = now()
    WHERE id = p_sesion_id;

    RETURN jsonb_build_object(
        'ok', true,
        'puntos', v_pts,
        'distancia', v_dist,
        'lat_real', v_lat_real,
        'lng_real', v_lng_real,
        'total_acumulado', v_total
    );
END;
$$;

REVOKE ALL ON FUNCTION public.registrar_tiro_sesion(uuid, integer, double precision, double precision) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.registrar_tiro_sesion(uuid, integer, double precision, double precision) TO anon, authenticated;

-- ----------------------------------------------------------------------------
-- 5. RPC: FINALIZAR SESIÓN Y ESCRIBIR PUNTAJE VERIFICADO EN `ranking`
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.finalizar_sesion_guessr(
    p_sesion_id uuid,
    p_nombre text,
    p_email text,
    p_juego text,
    p_liga text DEFAULT NULL
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_sesion public.sesiones_partida%ROWTYPE;
    v_nombre text := left(trim(COALESCE(p_nombre, '')), 24);
    v_juego text := trim(COALESCE(p_juego, ''));
    v_liga text := NULLIF(left(trim(COALESCE(p_liga, '')), 60), '');
    v_total integer;
    v_accion text;
    v_modo_compatible boolean := false;
BEGIN
    IF p_sesion_id IS NULL OR v_nombre = '' OR v_juego = '' THEN
        RETURN jsonb_build_object('ok', false, 'error', 'parametros_invalidos');
    END IF;

    SELECT *
    INTO v_sesion
    FROM public.sesiones_partida
    WHERE id = p_sesion_id
    FOR UPDATE;

    IF NOT FOUND OR v_sesion.finalizada OR v_sesion.creada_en < now() - interval '3 hours' THEN
        RETURN jsonb_build_object('ok', false, 'error', 'sesion_invalida');
    END IF;

    -- Verificar coherencia entre modo iniciado y tabla destino (evita jugar Promesa y anotarlo en Leyenda)
    IF v_sesion.modo IN ('guessr_facil', 'guessr_medio', 'guessr_dificil') THEN
        v_modo_compatible := (v_juego = v_sesion.modo);
    ELSIF v_sesion.modo LIKE 'diario_%' THEN
        v_modo_compatible := (v_juego = v_sesion.modo);
    ELSIF v_sesion.modo = 'versus' OR v_sesion.modo LIKE 'duelo_%' THEN
        v_modo_compatible := (v_juego LIKE 'duelo_%' AND length(v_juego) >= 7);
    END IF;

    IF NOT v_modo_compatible THEN
        RETURN jsonb_build_object('ok', false, 'error', 'modo_incompatible');
    END IF;

    -- Exigir las 5 rondas efectivamente puntuadas por el servidor
    IF NOT (
        v_sesion.rondas ? '1' AND
        v_sesion.rondas ? '2' AND
        v_sesion.rondas ? '3' AND
        v_sesion.rondas ? '4' AND
        v_sesion.rondas ? '5'
    ) THEN
        RETURN jsonb_build_object('ok', false, 'error', 'rondas_incompletas');
    END IF;

    -- Freno mínimo anti-bot instantáneo (6 segundos para 5 rondas; imperceptible en partidas reales)
    IF now() - v_sesion.creada_en < interval '6 seconds' THEN
        RETURN jsonb_build_object('ok', false, 'error', 'demasiado_rapido');
    END IF;

    -- Cierre atómico (impide doble envío o reutilización de la sesión)
    UPDATE public.sesiones_partida
    SET finalizada = true
    WHERE id = p_sesion_id;

    v_total := LEAST(25000, GREATEST(0, COALESCE(v_sesion.total_calculado, 0)));

    -- 1. Guardar en el ranking principal del modo jugado
    v_accion := public._ev_upsert_ranking_interno(v_nombre, v_total, p_email, v_juego);

    -- 2. Si fue Reto Diario, reflejar también en el ranking general `guessr`
    IF v_juego LIKE 'diario_%' THEN
        PERFORM public._ev_upsert_ranking_interno(v_nombre, v_total, p_email, 'guessr');
    END IF;

    -- 3. Si el jugador pertenece a una Liga de Amigos válida, reflejar también allí
    IF v_liga IS NOT NULL AND v_juego NOT LIKE 'duelo_%' THEN
        IF EXISTS (SELECT 1 FROM public.ligas WHERE nombre_liga = v_liga) THEN
            PERFORM public._ev_upsert_ranking_interno(v_nombre, v_total, p_email, 'duelo_' || v_liga);
        END IF;
    END IF;

    RETURN jsonb_build_object(
        'ok', true,
        'puntaje_oficial', v_total,
        'accion', v_accion
    );
END;
$$;

REVOKE ALL ON FUNCTION public.finalizar_sesion_guessr(uuid, text, text, text, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.finalizar_sesion_guessr(uuid, text, text, text, text) TO anon, authenticated;

-- ----------------------------------------------------------------------------
-- 6. RPC: FICHAR MIEMBRO EN LIGA DE AMIGOS (SIEMPRE CON 0 PTS, SIN INSERT DIRECTO)
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.fichar_miembro_liga(
    p_liga text,
    p_nombre text,
    p_email text DEFAULT '',
    p_limpiar_huerfanas boolean DEFAULT false
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_liga text := trim(COALESCE(p_liga, ''));
    v_nombre text := left(trim(COALESCE(p_nombre, '')), 24);
    v_email text := NULLIF(left(trim(COALESCE(p_email, '')), 120), '');
    v_creada timestamptz;
BEGIN
    IF v_liga = '' OR v_nombre = '' THEN
        RETURN jsonb_build_object('ok', false, 'error', 'parametros_invalidos');
    END IF;

    SELECT created_at
    INTO v_creada
    FROM public.ligas
    WHERE nombre_liga = v_liga
    LIMIT 1;

    IF NOT FOUND THEN
        RETURN jsonb_build_object('ok', false, 'error', 'liga_inexistente');
    END IF;

    -- Solo permite limpiar filas huérfanas durante los primeros 2 minutos tras crear la liga
    IF p_limpiar_huerfanas AND v_creada IS NOT NULL AND v_creada > now() - interval '2 minutes' THEN
        DELETE FROM public.ranking
        WHERE juego IN ('guessr_' || v_liga, 'duelo_' || v_liga);
    END IF;

    IF NOT EXISTS (
        SELECT 1
        FROM public.ranking
        WHERE juego = 'duelo_' || v_liga
          AND lower(trim(nombre)) = lower(v_nombre)
    ) THEN
        INSERT INTO public.ranking (nombre, puntaje, email, juego)
        VALUES (v_nombre, 0, v_email, 'duelo_' || v_liga);
    END IF;

    RETURN jsonb_build_object('ok', true);
END;
$$;

REVOKE ALL ON FUNCTION public.fichar_miembro_liga(text, text, text, boolean) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.fichar_miembro_liga(text, text, text, boolean) TO anon, authenticated;

-- ----------------------------------------------------------------------------
-- 7. ENDURECER `registrar_record_partida`: SOLO DESAFÍO DE ORDEN (MÁX. 12.400)
-- ----------------------------------------------------------------------------
DO $$
DECLARE
    r record;
BEGIN
    FOR r IN
        SELECT oid::regprocedure AS firma
        FROM pg_proc
        WHERE proname = 'registrar_record_partida'
          AND pronamespace = 'public'::regnamespace
    LOOP
        EXECUTE 'DROP FUNCTION IF EXISTS ' || r.firma;
    END LOOP;
END;
$$;

CREATE FUNCTION public.registrar_record_partida(
    p_nombre text,
    p_puntaje integer,
    p_email text,
    p_juego text
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_juego text := trim(COALESCE(p_juego, ''));
    v_puntaje integer;
    v_accion text;
BEGIN
    -- Los modos StadiumGuessr, Reto Diario y Ligas ahora pasan por finalizar_sesion_guessr
    IF v_juego NOT IN ('capacidad', 'antiguedad') THEN
        RETURN jsonb_build_object('ok', false, 'accion', 'bloqueado_usar_sesion');
    END IF;

    -- Máximo real humano de Desafío de Orden (10.000 base + bonus máx. con t >= 2s = 12.320)
    v_puntaje := LEAST(12320, GREATEST(0, COALESCE(p_puntaje, 0)));
    v_accion := public._ev_upsert_ranking_interno(p_nombre, v_puntaje, p_email, v_juego);

    RETURN jsonb_build_object(
        'ok', true,
        'puntaje_oficial', v_puntaje,
        'accion', v_accion
    );
END;
$$;

REVOKE ALL ON FUNCTION public.registrar_record_partida(text, integer, text, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.registrar_record_partida(text, integer, text, text) TO anon, authenticated;

-- ----------------------------------------------------------------------------
-- 8. CERRAR ESCRITURA DIRECTA SOBRE `public.ranking` (SE MANTIENEN LOS SELECT)
-- ----------------------------------------------------------------------------
REVOKE INSERT, UPDATE, DELETE ON TABLE public.ranking FROM anon, authenticated;

-- ----------------------------------------------------------------------------
-- 9. TRIGGER ANTI-CHEAT SILENCIOSO EN `public.perfiles` (XP + VELOCIDAD, SP Y MAXSCORE)
-- ----------------------------------------------------------------------------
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
    v_old_cap bigint;
    v_new_cap bigint;
    v_dj jsonb;
    v_old_dj jsonb;
    v_clave text;
    v_val numeric;
BEGIN
    -- Jamás tocar filas técnicas de Desafíos 24hs ni Salas Privadas 1v1
    IF NEW.id_usuario LIKE 'desafio_%' OR NEW.id_usuario LIKE 'sala_priv_%' THEN
        RETURN NEW;
    END IF;

    -- Impedir falsificar el timestamp desde el cliente
    NEW.updated_at := now();

    v_xp := GREATEST(0, COALESCE(NEW.experiencia, 0)::bigint);

    IF TG_OP = 'INSERT' THEN
        -- CRÍTICO (PostgreSQL UPSERT): en `INSERT ... ON CONFLICT DO UPDATE`,
        -- BEFORE INSERT corre ANTES del conflicto y pasa NEW como EXCLUDED al UPDATE.
        -- Si el usuario YA existe, dejamos pasar sin recortar para que BEFORE UPDATE valide contra OLD.
        IF EXISTS (SELECT 1 FROM public.perfiles WHERE id_usuario = NEW.id_usuario) THEN
            RETURN NEW;
        END IF;

        -- Solo cuentas genuinamente NUEVAS: tope holgado de 50k para 1ra partida offline + premios
        v_xp := LEAST(v_xp, 50000);
        v_m_ts := v_now_epoch;
        v_m_xp := v_xp;
        v_w_ts := v_now_epoch;
        v_w_xp := v_xp;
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

        -- Ventanas móviles confiables (leídas SOLO de OLD, inalterables desde el cliente):
        --   * 1 minuto (60s): máx 65.000 XP (1 Leyenda + premios reales entra sobrado; frena autoclickers)
        --   * 10 minutos (600s): máx 150.000 XP (frena bucles sostenidos como farmeo masivo)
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
            -- Protección monotónica: ningún dispositivo viejo ni error puede bajar el XP ya guardado
            v_xp := v_old_xp;
        ELSE
            -- Un salto único > 65k es inyección directa; ráfagas menores quedan acotadas por ambas ventanas
            IF v_delta_xp > 65000 THEN
                v_delta_ok := 0;
            ELSE
                v_permitido_m := GREATEST(0, 65000 - v_m_xp);
                v_permitido_w := GREATEST(0, 150000 - v_w_xp);
                v_delta_ok := LEAST(v_delta_xp, v_permitido_m, v_permitido_w);
            END IF;
            v_xp := v_old_xp + v_delta_ok;
            v_m_xp := v_m_xp + v_delta_ok;
            v_w_xp := v_w_xp + v_delta_ok;
        END IF;
    END IF;

    v_xp := LEAST(v_xp, 50000000);
    NEW.experiencia := v_xp;

    -- Sincronizar también campos críticos dentro de `datos_juego` si es un objeto JSON válido
    IF NEW.datos_juego IS NOT NULL AND jsonb_typeof(NEW.datos_juego) = 'object' THEN
        v_dj := NEW.datos_juego;

        -- Impedir inflar `datos_juego.xpTotal` por encima de la experiencia validada y sincronizar si se preservó v_old_xp
        IF jsonb_typeof(v_dj -> 'xpTotal') = 'number' THEN
            IF ((v_dj ->> 'xpTotal')::numeric) <> v_xp THEN
                v_dj := jsonb_set(v_dj, '{xpTotal}', to_jsonb(v_xp), true);
            END IF;
        END IF;

        -- Persistir estado interno de ventanas de velocidad (sobrescribe cualquier intento del cliente)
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

        -- Freno suave para Puntos de Habilidad (SP) en un solo guardado
        IF jsonb_typeof(v_dj -> 'puntosHabilidad') = 'number' THEN
            v_sp := GREATEST(0, FLOOR((v_dj ->> 'puntosHabilidad')::numeric)::bigint);
            IF TG_OP = 'INSERT' THEN
                v_sp := LEAST(v_sp, 150);
            ELSIF TG_OP = 'UPDATE' AND jsonb_typeof(v_old_dj -> 'puntosHabilidad') = 'number' THEN
                v_old_sp := GREATEST(0, FLOOR((v_old_dj ->> 'puntosHabilidad')::numeric)::bigint);
                IF v_sp - v_old_sp > 100 THEN
                    v_sp := v_old_sp;
                END IF;
            END IF;
            v_dj := jsonb_set(v_dj, '{puntosHabilidad}', to_jsonb(v_sp), true);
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
