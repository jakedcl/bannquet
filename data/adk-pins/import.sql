-- One-time adkmap pin import. Apply after drizzle/0032_pins_adk_import.sql on preview, then main at merge.
-- Idempotent: ON CONFLICT (source, external_id) DO NOTHING.
DO $$
DECLARE owner_id text;
BEGIN
  SELECT id INTO owner_id FROM users WHERE lower(handle) = lower('jakedcl') LIMIT 1;
  IF owner_id IS NULL THEN
    RAISE EXCEPTION 'No user with handle jakedcl';
  END IF;
  INSERT INTO pins (kind, point, title, note, created_by, source, external_id, import_type)
  VALUES (
    'put_in'::pin_kind,
    ST_SetSRID(ST_MakePoint(-74.4279244, 44.340283), 4326)::geography,
    'Canoe launch',
    NULL,
    owner_id,
    'adk-import',
    '0',
    'canoe_access_points'
  ) ON CONFLICT (source, external_id) WHERE source IS NOT NULL AND external_id IS NOT NULL DO NOTHING;
  INSERT INTO pins (kind, point, title, note, created_by, source, external_id, import_type)
  VALUES (
    'put_in'::pin_kind,
    ST_SetSRID(ST_MakePoint(-74.3612627, 44.3131371), 4326)::geography,
    'Canoe launch',
    NULL,
    owner_id,
    'adk-import',
    '1',
    'canoe_access_points'
  ) ON CONFLICT (source, external_id) WHERE source IS NOT NULL AND external_id IS NOT NULL DO NOTHING;
  INSERT INTO pins (kind, point, title, note, created_by, source, external_id, import_type)
  VALUES (
    'put_in'::pin_kind,
    ST_SetSRID(ST_MakePoint(-74.4093949, 44.324651), 4326)::geography,
    'Canoe launch',
    NULL,
    owner_id,
    'adk-import',
    '4',
    'canoe_access_points'
  ) ON CONFLICT (source, external_id) WHERE source IS NOT NULL AND external_id IS NOT NULL DO NOTHING;
  INSERT INTO pins (kind, point, title, note, created_by, source, external_id, import_type)
  VALUES (
    'put_in'::pin_kind,
    ST_SetSRID(ST_MakePoint(-74.398241, 44.3299367), 4326)::geography,
    'Canoe launch',
    NULL,
    owner_id,
    'adk-import',
    '5',
    'canoe_access_points'
  ) ON CONFLICT (source, external_id) WHERE source IS NOT NULL AND external_id IS NOT NULL DO NOTHING;
  INSERT INTO pins (kind, point, title, note, created_by, source, external_id, import_type)
  VALUES (
    'put_in'::pin_kind,
    ST_SetSRID(ST_MakePoint(-74.3031132, 44.3615732), 4326)::geography,
    'Canoe launch',
    NULL,
    owner_id,
    'adk-import',
    '6',
    'canoe_access_points'
  ) ON CONFLICT (source, external_id) WHERE source IS NOT NULL AND external_id IS NOT NULL DO NOTHING;
  INSERT INTO pins (kind, point, title, note, created_by, source, external_id, import_type)
  VALUES (
    'put_in'::pin_kind,
    ST_SetSRID(ST_MakePoint(-74.3907224, 44.36855), 4326)::geography,
    'Canoe launch',
    NULL,
    owner_id,
    'adk-import',
    '8',
    'canoe_access_points'
  ) ON CONFLICT (source, external_id) WHERE source IS NOT NULL AND external_id IS NOT NULL DO NOTHING;
  INSERT INTO pins (kind, point, title, note, created_by, source, external_id, import_type)
  VALUES (
    'put_in'::pin_kind,
    ST_SetSRID(ST_MakePoint(-74.3910301, 44.3691353), 4326)::geography,
    'Canoe launch',
    NULL,
    owner_id,
    'adk-import',
    '9',
    'canoe_access_points'
  ) ON CONFLICT (source, external_id) WHERE source IS NOT NULL AND external_id IS NOT NULL DO NOTHING;
  INSERT INTO pins (kind, point, title, note, created_by, source, external_id, import_type)
  VALUES (
    'put_in'::pin_kind,
    ST_SetSRID(ST_MakePoint(-74.1453542, 44.3486694), 4326)::geography,
    'Lake Colby Hand Launch',
    NULL,
    owner_id,
    'adk-import',
    '10',
    'canoe_access_points'
  ) ON CONFLICT (source, external_id) WHERE source IS NOT NULL AND external_id IS NOT NULL DO NOTHING;
  INSERT INTO pins (kind, point, title, note, created_by, source, external_id, import_type)
  VALUES (
    'put_in'::pin_kind,
    ST_SetSRID(ST_MakePoint(-74.3784397, 44.3123186), 4326)::geography,
    'Canoe launch',
    NULL,
    owner_id,
    'adk-import',
    '11',
    'canoe_access_points'
  ) ON CONFLICT (source, external_id) WHERE source IS NOT NULL AND external_id IS NOT NULL DO NOTHING;
  INSERT INTO pins (kind, point, title, note, created_by, source, external_id, import_type)
  VALUES (
    'put_in'::pin_kind,
    ST_SetSRID(ST_MakePoint(-74.3849155, 44.3118724), 4326)::geography,
    'Canoe launch',
    NULL,
    owner_id,
    'adk-import',
    '12',
    'canoe_access_points'
  ) ON CONFLICT (source, external_id) WHERE source IS NOT NULL AND external_id IS NOT NULL DO NOTHING;
  INSERT INTO pins (kind, point, title, note, created_by, source, external_id, import_type)
  VALUES (
    'put_in'::pin_kind,
    ST_SetSRID(ST_MakePoint(-74.3791523, 44.3097655), 4326)::geography,
    'Canoe launch',
    NULL,
    owner_id,
    'adk-import',
    '14',
    'canoe_access_points'
  ) ON CONFLICT (source, external_id) WHERE source IS NOT NULL AND external_id IS NOT NULL DO NOTHING;
  INSERT INTO pins (kind, point, title, note, created_by, source, external_id, import_type)
  VALUES (
    'put_in'::pin_kind,
    ST_SetSRID(ST_MakePoint(-74.3437572, 44.3379881), 4326)::geography,
    'Canoe launch',
    NULL,
    owner_id,
    'adk-import',
    '17',
    'canoe_access_points'
  ) ON CONFLICT (source, external_id) WHERE source IS NOT NULL AND external_id IS NOT NULL DO NOTHING;
  INSERT INTO pins (kind, point, title, note, created_by, source, external_id, import_type)
  VALUES (
    'put_in'::pin_kind,
    ST_SetSRID(ST_MakePoint(-74.3447526, 44.336887), 4326)::geography,
    'Canoe launch',
    NULL,
    owner_id,
    'adk-import',
    '18',
    'canoe_access_points'
  ) ON CONFLICT (source, external_id) WHERE source IS NOT NULL AND external_id IS NOT NULL DO NOTHING;
  INSERT INTO pins (kind, point, title, note, created_by, source, external_id, import_type)
  VALUES (
    'put_in'::pin_kind,
    ST_SetSRID(ST_MakePoint(-74.3531598, 44.3242777), 4326)::geography,
    'Canoe launch',
    NULL,
    owner_id,
    'adk-import',
    '19',
    'canoe_access_points'
  ) ON CONFLICT (source, external_id) WHERE source IS NOT NULL AND external_id IS NOT NULL DO NOTHING;
  INSERT INTO pins (kind, point, title, note, created_by, source, external_id, import_type)
  VALUES (
    'put_in'::pin_kind,
    ST_SetSRID(ST_MakePoint(-74.3526366, 44.3246119), 4326)::geography,
    'Canoe launch',
    NULL,
    owner_id,
    'adk-import',
    '20',
    'canoe_access_points'
  ) ON CONFLICT (source, external_id) WHERE source IS NOT NULL AND external_id IS NOT NULL DO NOTHING;
  INSERT INTO pins (kind, point, title, note, created_by, source, external_id, import_type)
  VALUES (
    'put_in'::pin_kind,
    ST_SetSRID(ST_MakePoint(-74.3620329, 44.326142), 4326)::geography,
    'Canoe launch',
    NULL,
    owner_id,
    'adk-import',
    '21',
    'canoe_access_points'
  ) ON CONFLICT (source, external_id) WHERE source IS NOT NULL AND external_id IS NOT NULL DO NOTHING;
  INSERT INTO pins (kind, point, title, note, created_by, source, external_id, import_type)
  VALUES (
    'put_in'::pin_kind,
    ST_SetSRID(ST_MakePoint(-74.3610557, 44.3255993), 4326)::geography,
    'Canoe launch',
    NULL,
    owner_id,
    'adk-import',
    '22',
    'canoe_access_points'
  ) ON CONFLICT (source, external_id) WHERE source IS NOT NULL AND external_id IS NOT NULL DO NOTHING;
  INSERT INTO pins (kind, point, title, note, created_by, source, external_id, import_type)
  VALUES (
    'put_in'::pin_kind,
    ST_SetSRID(ST_MakePoint(-74.360453, 44.3279761), 4326)::geography,
    'Canoe launch',
    NULL,
    owner_id,
    'adk-import',
    '23',
    'canoe_access_points'
  ) ON CONFLICT (source, external_id) WHERE source IS NOT NULL AND external_id IS NOT NULL DO NOTHING;
  INSERT INTO pins (kind, point, title, note, created_by, source, external_id, import_type)
  VALUES (
    'put_in'::pin_kind,
    ST_SetSRID(ST_MakePoint(-74.3592668, 44.3281985), 4326)::geography,
    'Canoe launch',
    NULL,
    owner_id,
    'adk-import',
    '24',
    'canoe_access_points'
  ) ON CONFLICT (source, external_id) WHERE source IS NOT NULL AND external_id IS NOT NULL DO NOTHING;
  INSERT INTO pins (kind, point, title, note, created_by, source, external_id, import_type)
  VALUES (
    'put_in'::pin_kind,
    ST_SetSRID(ST_MakePoint(-74.3485531, 44.3361435), 4326)::geography,
    'Canoe launch',
    NULL,
    owner_id,
    'adk-import',
    '25',
    'canoe_access_points'
  ) ON CONFLICT (source, external_id) WHERE source IS NOT NULL AND external_id IS NOT NULL DO NOTHING;
  INSERT INTO pins (kind, point, title, note, created_by, source, external_id, import_type)
  VALUES (
    'put_in'::pin_kind,
    ST_SetSRID(ST_MakePoint(-74.3471691, 44.3360394), 4326)::geography,
    'Canoe launch',
    NULL,
    owner_id,
    'adk-import',
    '26',
    'canoe_access_points'
  ) ON CONFLICT (source, external_id) WHERE source IS NOT NULL AND external_id IS NOT NULL DO NOTHING;
  INSERT INTO pins (kind, point, title, note, created_by, source, external_id, import_type)
  VALUES (
    'put_in'::pin_kind,
    ST_SetSRID(ST_MakePoint(-74.358527, 44.3138705), 4326)::geography,
    'Canoe launch',
    NULL,
    owner_id,
    'adk-import',
    '27',
    'canoe_access_points'
  ) ON CONFLICT (source, external_id) WHERE source IS NOT NULL AND external_id IS NOT NULL DO NOTHING;
  INSERT INTO pins (kind, point, title, note, created_by, source, external_id, import_type)
  VALUES (
    'put_in'::pin_kind,
    ST_SetSRID(ST_MakePoint(-74.3468937, 44.3105604), 4326)::geography,
    'Follensby Clear Pond Hand Launch #2',
    NULL,
    owner_id,
    'adk-import',
    '29',
    'canoe_access_points'
  ) ON CONFLICT (source, external_id) WHERE source IS NOT NULL AND external_id IS NOT NULL DO NOTHING;
  INSERT INTO pins (kind, point, title, note, created_by, source, external_id, import_type)
  VALUES (
    'put_in'::pin_kind,
    ST_SetSRID(ST_MakePoint(-74.3461524, 44.3394261), 4326)::geography,
    'Canoe launch',
    NULL,
    owner_id,
    'adk-import',
    '30',
    'canoe_access_points'
  ) ON CONFLICT (source, external_id) WHERE source IS NOT NULL AND external_id IS NOT NULL DO NOTHING;
  INSERT INTO pins (kind, point, title, note, created_by, source, external_id, import_type)
  VALUES (
    'put_in'::pin_kind,
    ST_SetSRID(ST_MakePoint(-74.401656, 44.3476582), 4326)::geography,
    'Canoe launch',
    NULL,
    owner_id,
    'adk-import',
    '31',
    'canoe_access_points'
  ) ON CONFLICT (source, external_id) WHERE source IS NOT NULL AND external_id IS NOT NULL DO NOTHING;
  INSERT INTO pins (kind, point, title, note, created_by, source, external_id, import_type)
  VALUES (
    'put_in'::pin_kind,
    ST_SetSRID(ST_MakePoint(-74.4102506, 44.3234746), 4326)::geography,
    'Canoe launch',
    NULL,
    owner_id,
    'adk-import',
    '33',
    'canoe_access_points'
  ) ON CONFLICT (source, external_id) WHERE source IS NOT NULL AND external_id IS NOT NULL DO NOTHING;
  INSERT INTO pins (kind, point, title, note, created_by, source, external_id, import_type)
  VALUES (
    'put_in'::pin_kind,
    ST_SetSRID(ST_MakePoint(-74.2702489, 44.4339218), 4326)::geography,
    'The Dock',
    NULL,
    owner_id,
    'adk-import',
    '34',
    'canoe_access_points'
  ) ON CONFLICT (source, external_id) WHERE source IS NOT NULL AND external_id IS NOT NULL DO NOTHING;
  INSERT INTO pins (kind, point, title, note, created_by, source, external_id, import_type)
  VALUES (
    'put_in'::pin_kind,
    ST_SetSRID(ST_MakePoint(-74.3902804, 44.365925), 4326)::geography,
    'Canoe launch',
    NULL,
    owner_id,
    'adk-import',
    '35',
    'canoe_access_points'
  ) ON CONFLICT (source, external_id) WHERE source IS NOT NULL AND external_id IS NOT NULL DO NOTHING;
  INSERT INTO pins (kind, point, title, note, created_by, source, external_id, import_type)
  VALUES (
    'put_in'::pin_kind,
    ST_SetSRID(ST_MakePoint(-74.4049618, 44.3625616), 4326)::geography,
    'Canoe launch',
    NULL,
    owner_id,
    'adk-import',
    '36',
    'canoe_access_points'
  ) ON CONFLICT (source, external_id) WHERE source IS NOT NULL AND external_id IS NOT NULL DO NOTHING;
  INSERT INTO pins (kind, point, title, note, created_by, source, external_id, import_type)
  VALUES (
    'put_in'::pin_kind,
    ST_SetSRID(ST_MakePoint(-74.4174884, 44.3478493), 4326)::geography,
    'Canoe launch',
    NULL,
    owner_id,
    'adk-import',
    '38',
    'canoe_access_points'
  ) ON CONFLICT (source, external_id) WHERE source IS NOT NULL AND external_id IS NOT NULL DO NOTHING;
  INSERT INTO pins (kind, point, title, note, created_by, source, external_id, import_type)
  VALUES (
    'put_in'::pin_kind,
    ST_SetSRID(ST_MakePoint(-74.4090389, 44.3606452), 4326)::geography,
    'Canoe launch',
    NULL,
    owner_id,
    'adk-import',
    '39',
    'canoe_access_points'
  ) ON CONFLICT (source, external_id) WHERE source IS NOT NULL AND external_id IS NOT NULL DO NOTHING;
  INSERT INTO pins (kind, point, title, note, created_by, source, external_id, import_type)
  VALUES (
    'put_in'::pin_kind,
    ST_SetSRID(ST_MakePoint(-74.2909299, 44.2534524), 4326)::geography,
    'Canoe launch',
    NULL,
    owner_id,
    'adk-import',
    '40',
    'canoe_access_points'
  ) ON CONFLICT (source, external_id) WHERE source IS NOT NULL AND external_id IS NOT NULL DO NOTHING;
  INSERT INTO pins (kind, point, title, note, created_by, source, external_id, import_type)
  VALUES (
    'put_in'::pin_kind,
    ST_SetSRID(ST_MakePoint(-74.3149721, 44.238796), 4326)::geography,
    'Indian Carry Hand Launch (Upper Saranac Lake)',
    NULL,
    owner_id,
    'adk-import',
    '41',
    'canoe_access_points'
  ) ON CONFLICT (source, external_id) WHERE source IS NOT NULL AND external_id IS NOT NULL DO NOTHING;
  INSERT INTO pins (kind, point, title, note, created_by, source, external_id, import_type)
  VALUES (
    'put_in'::pin_kind,
    ST_SetSRID(ST_MakePoint(-74.1310699, 44.323868), 4326)::geography,
    'Canoe launch',
    NULL,
    owner_id,
    'adk-import',
    '42',
    'canoe_access_points'
  ) ON CONFLICT (source, external_id) WHERE source IS NOT NULL AND external_id IS NOT NULL DO NOTHING;
  INSERT INTO pins (kind, point, title, note, created_by, source, external_id, import_type)
  VALUES (
    'put_in'::pin_kind,
    ST_SetSRID(ST_MakePoint(-74.1329364, 44.3253162), 4326)::geography,
    'Canoe launch',
    NULL,
    owner_id,
    'adk-import',
    '43',
    'canoe_access_points'
  ) ON CONFLICT (source, external_id) WHERE source IS NOT NULL AND external_id IS NOT NULL DO NOTHING;
  INSERT INTO pins (kind, point, title, note, created_by, source, external_id, import_type)
  VALUES (
    'put_in'::pin_kind,
    ST_SetSRID(ST_MakePoint(-74.406947, 44.3695515), 4326)::geography,
    'Canoe launch',
    NULL,
    owner_id,
    'adk-import',
    '44',
    'canoe_access_points'
  ) ON CONFLICT (source, external_id) WHERE source IS NOT NULL AND external_id IS NOT NULL DO NOTHING;
  INSERT INTO pins (kind, point, title, note, created_by, source, external_id, import_type)
  VALUES (
    'put_in'::pin_kind,
    ST_SetSRID(ST_MakePoint(-74.411089, 44.3700652), 4326)::geography,
    'Canoe launch',
    NULL,
    owner_id,
    'adk-import',
    '45',
    'canoe_access_points'
  ) ON CONFLICT (source, external_id) WHERE source IS NOT NULL AND external_id IS NOT NULL DO NOTHING;
  INSERT INTO pins (kind, point, title, note, created_by, source, external_id, import_type)
  VALUES (
    'put_in'::pin_kind,
    ST_SetSRID(ST_MakePoint(-74.2698388, 44.3953903), 4326)::geography,
    'Canoe launch',
    NULL,
    owner_id,
    'adk-import',
    '46',
    'canoe_access_points'
  ) ON CONFLICT (source, external_id) WHERE source IS NOT NULL AND external_id IS NOT NULL DO NOTHING;
  INSERT INTO pins (kind, point, title, note, created_by, source, external_id, import_type)
  VALUES (
    'put_in'::pin_kind,
    ST_SetSRID(ST_MakePoint(-74.4120906, 44.3395478), 4326)::geography,
    'East Pine Pond Hand Launch',
    NULL,
    owner_id,
    'adk-import',
    '49',
    'canoe_access_points'
  ) ON CONFLICT (source, external_id) WHERE source IS NOT NULL AND external_id IS NOT NULL DO NOTHING;
  INSERT INTO pins (kind, point, title, note, created_by, source, external_id, import_type)
  VALUES (
    'put_in'::pin_kind,
    ST_SetSRID(ST_MakePoint(-74.4244274, 44.3380856), 4326)::geography,
    'Canoe launch',
    NULL,
    owner_id,
    'adk-import',
    '50',
    'canoe_access_points'
  ) ON CONFLICT (source, external_id) WHERE source IS NOT NULL AND external_id IS NOT NULL DO NOTHING;
  INSERT INTO pins (kind, point, title, note, created_by, source, external_id, import_type)
  VALUES (
    'put_in'::pin_kind,
    ST_SetSRID(ST_MakePoint(-74.4235496, 44.3385231), 4326)::geography,
    'Canoe launch',
    NULL,
    owner_id,
    'adk-import',
    '51',
    'canoe_access_points'
  ) ON CONFLICT (source, external_id) WHERE source IS NOT NULL AND external_id IS NOT NULL DO NOTHING;
  INSERT INTO pins (kind, point, title, note, created_by, source, external_id, import_type)
  VALUES (
    'put_in'::pin_kind,
    ST_SetSRID(ST_MakePoint(-74.1513448, 44.3294761), 4326)::geography,
    'Canoe launch',
    NULL,
    owner_id,
    'adk-import',
    '54',
    'canoe_access_points'
  ) ON CONFLICT (source, external_id) WHERE source IS NOT NULL AND external_id IS NOT NULL DO NOTHING;
  INSERT INTO pins (kind, point, title, note, created_by, source, external_id, import_type)
  VALUES (
    'put_in'::pin_kind,
    ST_SetSRID(ST_MakePoint(-74.4154309, 44.3239381), 4326)::geography,
    'Canoe launch',
    NULL,
    owner_id,
    'adk-import',
    '55',
    'canoe_access_points'
  ) ON CONFLICT (source, external_id) WHERE source IS NOT NULL AND external_id IS NOT NULL DO NOTHING;
  INSERT INTO pins (kind, point, title, note, created_by, source, external_id, import_type)
  VALUES (
    'put_in'::pin_kind,
    ST_SetSRID(ST_MakePoint(-74.4153809, 44.3237849), 4326)::geography,
    'Canoe launch',
    NULL,
    owner_id,
    'adk-import',
    '56',
    'canoe_access_points'
  ) ON CONFLICT (source, external_id) WHERE source IS NOT NULL AND external_id IS NOT NULL DO NOTHING;
  INSERT INTO pins (kind, point, title, note, created_by, source, external_id, import_type)
  VALUES (
    'camp'::pin_kind,
    ST_SetSRID(ST_MakePoint(-73.717599, 44.1752571), 4326)::geography,
    'Giant Mountain Lean-to',
    NULL,
    owner_id,
    'adk-import',
    '188',
    'leantos'
  ) ON CONFLICT (source, external_id) WHERE source IS NOT NULL AND external_id IS NOT NULL DO NOTHING;
  INSERT INTO pins (kind, point, title, note, created_by, source, external_id, import_type)
  VALUES (
    'camp'::pin_kind,
    ST_SetSRID(ST_MakePoint(-74.17053, 44.176846), 4326)::geography,
    'Ward Brook Lean-to',
    NULL,
    owner_id,
    'adk-import',
    '189',
    'leantos'
  ) ON CONFLICT (source, external_id) WHERE source IS NOT NULL AND external_id IS NOT NULL DO NOTHING;
  INSERT INTO pins (kind, point, title, note, created_by, source, external_id, import_type)
  VALUES (
    'camp'::pin_kind,
    ST_SetSRID(ST_MakePoint(-74.1847108, 44.182738), 4326)::geography,
    'Blueberry Lean-to',
    NULL,
    owner_id,
    'adk-import',
    '190',
    'leantos'
  ) ON CONFLICT (source, external_id) WHERE source IS NOT NULL AND external_id IS NOT NULL DO NOTHING;
  INSERT INTO pins (kind, point, title, note, created_by, source, external_id, import_type)
  VALUES (
    'camp'::pin_kind,
    ST_SetSRID(ST_MakePoint(-73.8851767, 44.1417294), 4326)::geography,
    'Bushnell Falls Lean-to #2',
    NULL,
    owner_id,
    'adk-import',
    '195',
    'leantos'
  ) ON CONFLICT (source, external_id) WHERE source IS NOT NULL AND external_id IS NOT NULL DO NOTHING;
  INSERT INTO pins (kind, point, title, note, created_by, source, external_id, import_type)
  VALUES (
    'camp'::pin_kind,
    ST_SetSRID(ST_MakePoint(-73.9000332, 44.1275511), 4326)::geography,
    'Slant Rock Lean-to',
    NULL,
    owner_id,
    'adk-import',
    '196',
    'leantos'
  ) ON CONFLICT (source, external_id) WHERE source IS NOT NULL AND external_id IS NOT NULL DO NOTHING;
  INSERT INTO pins (kind, point, title, note, created_by, source, external_id, import_type)
  VALUES (
    'camp'::pin_kind,
    ST_SetSRID(ST_MakePoint(-73.8611024, 44.1584848), 4326)::geography,
    'Crandall Lean-to',
    NULL,
    owner_id,
    'adk-import',
    '208',
    'leantos'
  ) ON CONFLICT (source, external_id) WHERE source IS NOT NULL AND external_id IS NOT NULL DO NOTHING;
  INSERT INTO pins (kind, point, title, note, created_by, source, external_id, import_type)
  VALUES (
    'camp'::pin_kind,
    ST_SetSRID(ST_MakePoint(-73.9476986, 44.1620181), 4326)::geography,
    'Phelps Brook Lean-to',
    NULL,
    owner_id,
    'adk-import',
    '214',
    'leantos'
  ) ON CONFLICT (source, external_id) WHERE source IS NOT NULL AND external_id IS NOT NULL DO NOTHING;
  INSERT INTO pins (kind, point, title, note, created_by, source, external_id, import_type)
  VALUES (
    'camp'::pin_kind,
    ST_SetSRID(ST_MakePoint(-73.8604896, 44.1594701), 4326)::geography,
    'Myers Lean-To',
    NULL,
    owner_id,
    'adk-import',
    '215',
    'leantos'
  ) ON CONFLICT (source, external_id) WHERE source IS NOT NULL AND external_id IS NOT NULL DO NOTHING;
  INSERT INTO pins (kind, point, title, note, created_by, source, external_id, import_type)
  VALUES (
    'camp'::pin_kind,
    ST_SetSRID(ST_MakePoint(-73.8600386, 44.1594809), 4326)::geography,
    'Goodwin Lean-To',
    NULL,
    owner_id,
    'adk-import',
    '216',
    'leantos'
  ) ON CONFLICT (source, external_id) WHERE source IS NOT NULL AND external_id IS NOT NULL DO NOTHING;
  INSERT INTO pins (kind, point, title, note, created_by, source, external_id, import_type)
  VALUES (
    'camp'::pin_kind,
    ST_SetSRID(ST_MakePoint(-73.9522931, 44.1435983), 4326)::geography,
    'Marcy Brook Lean-to',
    NULL,
    owner_id,
    'adk-import',
    '222',
    'leantos'
  ) ON CONFLICT (source, external_id) WHERE source IS NOT NULL AND external_id IS NOT NULL DO NOTHING;
  INSERT INTO pins (kind, point, title, note, created_by, source, external_id, import_type)
  VALUES (
    'camp'::pin_kind,
    ST_SetSRID(ST_MakePoint(-74.1537492, 44.1276924), 4326)::geography,
    'Northern Lean-tos',
    NULL,
    owner_id,
    'adk-import',
    '223',
    'leantos'
  ) ON CONFLICT (source, external_id) WHERE source IS NOT NULL AND external_id IS NOT NULL DO NOTHING;
  INSERT INTO pins (kind, point, title, note, created_by, source, external_id, import_type)
  VALUES (
    'parking'::pin_kind,
    ST_SetSRID(ST_MakePoint(-74.6001564, 44.2428195), 4326)::geography,
    'Parking',
    NULL,
    owner_id,
    'adk-import',
    '593',
    'parking'
  ) ON CONFLICT (source, external_id) WHERE source IS NOT NULL AND external_id IS NOT NULL DO NOTHING;
  INSERT INTO pins (kind, point, title, note, created_by, source, external_id, import_type)
  VALUES (
    'parking'::pin_kind,
    ST_SetSRID(ST_MakePoint(-74.4838121, 44.1956858), 4326)::geography,
    'Parking',
    NULL,
    owner_id,
    'adk-import',
    '594',
    'parking'
  ) ON CONFLICT (source, external_id) WHERE source IS NOT NULL AND external_id IS NOT NULL DO NOTHING;
  INSERT INTO pins (kind, point, title, note, created_by, source, external_id, import_type)
  VALUES (
    'parking'::pin_kind,
    ST_SetSRID(ST_MakePoint(-74.1263005, 44.330764), 4326)::geography,
    'Parking',
    NULL,
    owner_id,
    'adk-import',
    '597',
    'parking'
  ) ON CONFLICT (source, external_id) WHERE source IS NOT NULL AND external_id IS NOT NULL DO NOTHING;
  INSERT INTO pins (kind, point, title, note, created_by, source, external_id, import_type)
  VALUES (
    'parking'::pin_kind,
    ST_SetSRID(ST_MakePoint(-73.7586224, 44.3478806), 4326)::geography,
    'Parking',
    NULL,
    owner_id,
    'adk-import',
    '598',
    'parking'
  ) ON CONFLICT (source, external_id) WHERE source IS NOT NULL AND external_id IS NOT NULL DO NOTHING;
  INSERT INTO pins (kind, point, title, note, created_by, source, external_id, import_type)
  VALUES (
    'parking'::pin_kind,
    ST_SetSRID(ST_MakePoint(-73.7593551, 44.1472871), 4326)::geography,
    'Parking',
    NULL,
    owner_id,
    'adk-import',
    '603',
    'parking'
  ) ON CONFLICT (source, external_id) WHERE source IS NOT NULL AND external_id IS NOT NULL DO NOTHING;
  INSERT INTO pins (kind, point, title, note, created_by, source, external_id, import_type)
  VALUES (
    'parking'::pin_kind,
    ST_SetSRID(ST_MakePoint(-73.7629194, 44.1491231), 4326)::geography,
    'Giant Mountain Wilderness Car Parking',
    NULL,
    owner_id,
    'adk-import',
    '604',
    'parking'
  ) ON CONFLICT (source, external_id) WHERE source IS NOT NULL AND external_id IS NOT NULL DO NOTHING;
  INSERT INTO pins (kind, point, title, note, created_by, source, external_id, import_type)
  VALUES (
    'parking'::pin_kind,
    ST_SetSRID(ST_MakePoint(-73.8624294, 44.2373192), 4326)::geography,
    'Pitchoff Walls Car Parking',
    NULL,
    owner_id,
    'adk-import',
    '605',
    'parking'
  ) ON CONFLICT (source, external_id) WHERE source IS NOT NULL AND external_id IS NOT NULL DO NOTHING;
  INSERT INTO pins (kind, point, title, note, created_by, source, external_id, import_type)
  VALUES (
    'parking'::pin_kind,
    ST_SetSRID(ST_MakePoint(-74.0049772, 44.3098204), 4326)::geography,
    'Parking',
    NULL,
    owner_id,
    'adk-import',
    '611',
    'parking'
  ) ON CONFLICT (source, external_id) WHERE source IS NOT NULL AND external_id IS NOT NULL DO NOTHING;
  INSERT INTO pins (kind, point, title, note, created_by, source, external_id, import_type)
  VALUES (
    'parking'::pin_kind,
    ST_SetSRID(ST_MakePoint(-74.0037562, 44.3105682), 4326)::geography,
    'Parking',
    NULL,
    owner_id,
    'adk-import',
    '612',
    'parking'
  ) ON CONFLICT (source, external_id) WHERE source IS NOT NULL AND external_id IS NOT NULL DO NOTHING;
  INSERT INTO pins (kind, point, title, note, created_by, source, external_id, import_type)
  VALUES (
    'parking'::pin_kind,
    ST_SetSRID(ST_MakePoint(-74.0040532, 44.3109598), 4326)::geography,
    'Parking',
    NULL,
    owner_id,
    'adk-import',
    '613',
    'parking'
  ) ON CONFLICT (source, external_id) WHERE source IS NOT NULL AND external_id IS NOT NULL DO NOTHING;
  INSERT INTO pins (kind, point, title, note, created_by, source, external_id, import_type)
  VALUES (
    'parking'::pin_kind,
    ST_SetSRID(ST_MakePoint(-73.628979, 44.2231862), 4326)::geography,
    'Parking',
    NULL,
    owner_id,
    'adk-import',
    '614',
    'parking'
  ) ON CONFLICT (source, external_id) WHERE source IS NOT NULL AND external_id IS NOT NULL DO NOTHING;
  INSERT INTO pins (kind, point, title, note, created_by, source, external_id, import_type)
  VALUES (
    'parking'::pin_kind,
    ST_SetSRID(ST_MakePoint(-73.6325352, 44.2273225), 4326)::geography,
    'Parking',
    NULL,
    owner_id,
    'adk-import',
    '615',
    'parking'
  ) ON CONFLICT (source, external_id) WHERE source IS NOT NULL AND external_id IS NOT NULL DO NOTHING;
  INSERT INTO pins (kind, point, title, note, created_by, source, external_id, import_type)
  VALUES (
    'parking'::pin_kind,
    ST_SetSRID(ST_MakePoint(-73.6349028, 44.2274636), 4326)::geography,
    'Parking',
    NULL,
    owner_id,
    'adk-import',
    '616',
    'parking'
  ) ON CONFLICT (source, external_id) WHERE source IS NOT NULL AND external_id IS NOT NULL DO NOTHING;
  INSERT INTO pins (kind, point, title, note, created_by, source, external_id, import_type)
  VALUES (
    'parking'::pin_kind,
    ST_SetSRID(ST_MakePoint(-73.677755, 44.0435906), 4326)::geography,
    'Parking',
    NULL,
    owner_id,
    'adk-import',
    '617',
    'parking'
  ) ON CONFLICT (source, external_id) WHERE source IS NOT NULL AND external_id IS NOT NULL DO NOTHING;
  INSERT INTO pins (kind, point, title, note, created_by, source, external_id, import_type)
  VALUES (
    'parking'::pin_kind,
    ST_SetSRID(ST_MakePoint(-73.6171417, 44.1860309), 4326)::geography,
    'Parking',
    NULL,
    owner_id,
    'adk-import',
    '618',
    'parking'
  ) ON CONFLICT (source, external_id) WHERE source IS NOT NULL AND external_id IS NOT NULL DO NOTHING;
  INSERT INTO pins (kind, point, title, note, created_by, source, external_id, import_type)
  VALUES (
    'parking'::pin_kind,
    ST_SetSRID(ST_MakePoint(-74.1414412, 44.3453717), 4326)::geography,
    'Parking',
    NULL,
    owner_id,
    'adk-import',
    '619',
    'parking'
  ) ON CONFLICT (source, external_id) WHERE source IS NOT NULL AND external_id IS NOT NULL DO NOTHING;
  INSERT INTO pins (kind, point, title, note, created_by, source, external_id, import_type)
  VALUES (
    'parking'::pin_kind,
    ST_SetSRID(ST_MakePoint(-73.8992781, 44.2256337), 4326)::geography,
    'Parking',
    NULL,
    owner_id,
    'adk-import',
    '620',
    'parking'
  ) ON CONFLICT (source, external_id) WHERE source IS NOT NULL AND external_id IS NOT NULL DO NOTHING;
  INSERT INTO pins (kind, point, title, note, created_by, source, external_id, import_type)
  VALUES (
    'parking'::pin_kind,
    ST_SetSRID(ST_MakePoint(-73.6045539, 44.0347776), 4326)::geography,
    'Parking',
    NULL,
    owner_id,
    'adk-import',
    '621',
    'parking'
  ) ON CONFLICT (source, external_id) WHERE source IS NOT NULL AND external_id IS NOT NULL DO NOTHING;
  INSERT INTO pins (kind, point, title, note, created_by, source, external_id, import_type)
  VALUES (
    'parking'::pin_kind,
    ST_SetSRID(ST_MakePoint(-73.6671587, 44.0790949), 4326)::geography,
    'Parking',
    NULL,
    owner_id,
    'adk-import',
    '622',
    'parking'
  ) ON CONFLICT (source, external_id) WHERE source IS NOT NULL AND external_id IS NOT NULL DO NOTHING;
  INSERT INTO pins (kind, point, title, note, created_by, source, external_id, import_type)
  VALUES (
    'parking'::pin_kind,
    ST_SetSRID(ST_MakePoint(-73.613416, 44.2224978), 4326)::geography,
    'Parking',
    NULL,
    owner_id,
    'adk-import',
    '624',
    'parking'
  ) ON CONFLICT (source, external_id) WHERE source IS NOT NULL AND external_id IS NOT NULL DO NOTHING;
  INSERT INTO pins (kind, point, title, note, created_by, source, external_id, import_type)
  VALUES (
    'parking'::pin_kind,
    ST_SetSRID(ST_MakePoint(-73.6124149, 44.2201349), 4326)::geography,
    'Parking',
    NULL,
    owner_id,
    'adk-import',
    '625',
    'parking'
  ) ON CONFLICT (source, external_id) WHERE source IS NOT NULL AND external_id IS NOT NULL DO NOTHING;
  INSERT INTO pins (kind, point, title, note, created_by, source, external_id, import_type)
  VALUES (
    'parking'::pin_kind,
    ST_SetSRID(ST_MakePoint(-73.6235808, 44.2290931), 4326)::geography,
    'Parking',
    NULL,
    owner_id,
    'adk-import',
    '626',
    'parking'
  ) ON CONFLICT (source, external_id) WHERE source IS NOT NULL AND external_id IS NOT NULL DO NOTHING;
  INSERT INTO pins (kind, point, title, note, created_by, source, external_id, import_type)
  VALUES (
    'parking'::pin_kind,
    ST_SetSRID(ST_MakePoint(-73.5635365, 44.2667552), 4326)::geography,
    'Parking',
    NULL,
    owner_id,
    'adk-import',
    '627',
    'parking'
  ) ON CONFLICT (source, external_id) WHERE source IS NOT NULL AND external_id IS NOT NULL DO NOTHING;
  INSERT INTO pins (kind, point, title, note, created_by, source, external_id, import_type)
  VALUES (
    'parking'::pin_kind,
    ST_SetSRID(ST_MakePoint(-73.5572688, 44.2570417), 4326)::geography,
    'Parking',
    NULL,
    owner_id,
    'adk-import',
    '628',
    'parking'
  ) ON CONFLICT (source, external_id) WHERE source IS NOT NULL AND external_id IS NOT NULL DO NOTHING;
  INSERT INTO pins (kind, point, title, note, created_by, source, external_id, import_type)
  VALUES (
    'parking'::pin_kind,
    ST_SetSRID(ST_MakePoint(-73.9433813, 43.9997912), 4326)::geography,
    'Parking',
    NULL,
    owner_id,
    'adk-import',
    '630',
    'parking'
  ) ON CONFLICT (source, external_id) WHERE source IS NOT NULL AND external_id IS NOT NULL DO NOTHING;
  INSERT INTO pins (kind, point, title, note, created_by, source, external_id, import_type)
  VALUES (
    'parking'::pin_kind,
    ST_SetSRID(ST_MakePoint(-74.0071328, 44.3125422), 4326)::geography,
    'Parking',
    NULL,
    owner_id,
    'adk-import',
    '631',
    'parking'
  ) ON CONFLICT (source, external_id) WHERE source IS NOT NULL AND external_id IS NOT NULL DO NOTHING;
  INSERT INTO pins (kind, point, title, note, created_by, source, external_id, import_type)
  VALUES (
    'parking'::pin_kind,
    ST_SetSRID(ST_MakePoint(-73.7872147, 44.1919756), 4326)::geography,
    'Parking',
    NULL,
    owner_id,
    'adk-import',
    '632',
    'parking'
  ) ON CONFLICT (source, external_id) WHERE source IS NOT NULL AND external_id IS NOT NULL DO NOTHING;
  INSERT INTO pins (kind, point, title, note, created_by, source, external_id, import_type)
  VALUES (
    'parking'::pin_kind,
    ST_SetSRID(ST_MakePoint(-73.7085046, 43.9870999), 4326)::geography,
    'Parking',
    NULL,
    owner_id,
    'adk-import',
    '633',
    'parking'
  ) ON CONFLICT (source, external_id) WHERE source IS NOT NULL AND external_id IS NOT NULL DO NOTHING;
  INSERT INTO pins (kind, point, title, note, created_by, source, external_id, import_type)
  VALUES (
    'parking'::pin_kind,
    ST_SetSRID(ST_MakePoint(-73.6965232, 43.9904772), 4326)::geography,
    'Parking',
    NULL,
    owner_id,
    'adk-import',
    '634',
    'parking'
  ) ON CONFLICT (source, external_id) WHERE source IS NOT NULL AND external_id IS NOT NULL DO NOTHING;
  INSERT INTO pins (kind, point, title, note, created_by, source, external_id, import_type)
  VALUES (
    'parking'::pin_kind,
    ST_SetSRID(ST_MakePoint(-73.6636555, 43.9923909), 4326)::geography,
    'Parking',
    NULL,
    owner_id,
    'adk-import',
    '635',
    'parking'
  ) ON CONFLICT (source, external_id) WHERE source IS NOT NULL AND external_id IS NOT NULL DO NOTHING;
  INSERT INTO pins (kind, point, title, note, created_by, source, external_id, import_type)
  VALUES (
    'parking'::pin_kind,
    ST_SetSRID(ST_MakePoint(-73.6582365, 43.9973596), 4326)::geography,
    'Parking',
    NULL,
    owner_id,
    'adk-import',
    '637',
    'parking'
  ) ON CONFLICT (source, external_id) WHERE source IS NOT NULL AND external_id IS NOT NULL DO NOTHING;
  INSERT INTO pins (kind, point, title, note, created_by, source, external_id, import_type)
  VALUES (
    'parking'::pin_kind,
    ST_SetSRID(ST_MakePoint(-73.6505674, 44.0002944), 4326)::geography,
    'Parking',
    NULL,
    owner_id,
    'adk-import',
    '638',
    'parking'
  ) ON CONFLICT (source, external_id) WHERE source IS NOT NULL AND external_id IS NOT NULL DO NOTHING;
  INSERT INTO pins (kind, point, title, note, created_by, source, external_id, import_type)
  VALUES (
    'parking'::pin_kind,
    ST_SetSRID(ST_MakePoint(-73.6420182, 44.0056852), 4326)::geography,
    'Parking',
    NULL,
    owner_id,
    'adk-import',
    '639',
    'parking'
  ) ON CONFLICT (source, external_id) WHERE source IS NOT NULL AND external_id IS NOT NULL DO NOTHING;
  INSERT INTO pins (kind, point, title, note, created_by, source, external_id, import_type)
  VALUES (
    'parking'::pin_kind,
    ST_SetSRID(ST_MakePoint(-73.6327998, 44.0164272), 4326)::geography,
    'Parking',
    NULL,
    owner_id,
    'adk-import',
    '640',
    'parking'
  ) ON CONFLICT (source, external_id) WHERE source IS NOT NULL AND external_id IS NOT NULL DO NOTHING;
  INSERT INTO pins (kind, point, title, note, created_by, source, external_id, import_type)
  VALUES (
    'parking'::pin_kind,
    ST_SetSRID(ST_MakePoint(-73.6168145, 44.027642), 4326)::geography,
    'Parking',
    NULL,
    owner_id,
    'adk-import',
    '642',
    'parking'
  ) ON CONFLICT (source, external_id) WHERE source IS NOT NULL AND external_id IS NOT NULL DO NOTHING;
  INSERT INTO pins (kind, point, title, note, created_by, source, external_id, import_type)
  VALUES (
    'parking'::pin_kind,
    ST_SetSRID(ST_MakePoint(-73.8090829, 44.3060421), 4326)::geography,
    'Parking',
    NULL,
    owner_id,
    'adk-import',
    '646',
    'parking'
  ) ON CONFLICT (source, external_id) WHERE source IS NOT NULL AND external_id IS NOT NULL DO NOTHING;
  INSERT INTO pins (kind, point, title, note, created_by, source, external_id, import_type)
  VALUES (
    'parking'::pin_kind,
    ST_SetSRID(ST_MakePoint(-73.7796032, 44.2452404), 4326)::geography,
    'Parking',
    NULL,
    owner_id,
    'adk-import',
    '649',
    'parking'
  ) ON CONFLICT (source, external_id) WHERE source IS NOT NULL AND external_id IS NOT NULL DO NOTHING;
  INSERT INTO pins (kind, point, title, note, created_by, source, external_id, import_type)
  VALUES (
    'parking'::pin_kind,
    ST_SetSRID(ST_MakePoint(-73.8369745, 44.3977415), 4326)::geography,
    'Parking',
    NULL,
    owner_id,
    'adk-import',
    '650',
    'parking'
  ) ON CONFLICT (source, external_id) WHERE source IS NOT NULL AND external_id IS NOT NULL DO NOTHING;
  INSERT INTO pins (kind, point, title, note, created_by, source, external_id, import_type)
  VALUES (
    'parking'::pin_kind,
    ST_SetSRID(ST_MakePoint(-73.5620064, 44.1155813), 4326)::geography,
    'Parking',
    NULL,
    owner_id,
    'adk-import',
    '651',
    'parking'
  ) ON CONFLICT (source, external_id) WHERE source IS NOT NULL AND external_id IS NOT NULL DO NOTHING;
  INSERT INTO pins (kind, point, title, note, created_by, source, external_id, import_type)
  VALUES (
    'parking'::pin_kind,
    ST_SetSRID(ST_MakePoint(-73.5587871, 44.1132074), 4326)::geography,
    'Parking',
    NULL,
    owner_id,
    'adk-import',
    '652',
    'parking'
  ) ON CONFLICT (source, external_id) WHERE source IS NOT NULL AND external_id IS NOT NULL DO NOTHING;
  INSERT INTO pins (kind, point, title, note, created_by, source, external_id, import_type)
  VALUES (
    'parking'::pin_kind,
    ST_SetSRID(ST_MakePoint(-73.536834, 44.0898224), 4326)::geography,
    'Parking',
    NULL,
    owner_id,
    'adk-import',
    '653',
    'parking'
  ) ON CONFLICT (source, external_id) WHERE source IS NOT NULL AND external_id IS NOT NULL DO NOTHING;
  INSERT INTO pins (kind, point, title, note, created_by, source, external_id, import_type)
  VALUES (
    'parking'::pin_kind,
    ST_SetSRID(ST_MakePoint(-73.5540889, 44.0961815), 4326)::geography,
    'Parking',
    NULL,
    owner_id,
    'adk-import',
    '654',
    'parking'
  ) ON CONFLICT (source, external_id) WHERE source IS NOT NULL AND external_id IS NOT NULL DO NOTHING;
  INSERT INTO pins (kind, point, title, note, created_by, source, external_id, import_type)
  VALUES (
    'camp'::pin_kind,
    ST_SetSRID(ST_MakePoint(-74.5627795, 44.139187), 4326)::geography,
    'Mountain Camp Dam',
    NULL,
    owner_id,
    'adk-import',
    '657',
    'primitive_sites'
  ) ON CONFLICT (source, external_id) WHERE source IS NOT NULL AND external_id IS NOT NULL DO NOTHING;
  INSERT INTO pins (kind, point, title, note, created_by, source, external_id, import_type)
  VALUES (
    'camp'::pin_kind,
    ST_SetSRID(ST_MakePoint(-73.939981, 44.1533083), 4326)::geography,
    'Campsite',
    NULL,
    owner_id,
    'adk-import',
    '658',
    'primitive_sites'
  ) ON CONFLICT (source, external_id) WHERE source IS NOT NULL AND external_id IS NOT NULL DO NOTHING;
  INSERT INTO pins (kind, point, title, note, created_by, source, external_id, import_type)
  VALUES (
    'camp'::pin_kind,
    ST_SetSRID(ST_MakePoint(-73.5738884, 44.1539396), 4326)::geography,
    'Lincoln Pond Interior Campsites',
    NULL,
    owner_id,
    'adk-import',
    '659',
    'primitive_sites'
  ) ON CONFLICT (source, external_id) WHERE source IS NOT NULL AND external_id IS NOT NULL DO NOTHING;
  INSERT INTO pins (kind, point, title, note, created_by, source, external_id, import_type)
  VALUES (
    'camp'::pin_kind,
    ST_SetSRID(ST_MakePoint(-73.5553918, 44.1650232), 4326)::geography,
    'Lincoln Pond Interior Campsites',
    NULL,
    owner_id,
    'adk-import',
    '660',
    'primitive_sites'
  ) ON CONFLICT (source, external_id) WHERE source IS NOT NULL AND external_id IS NOT NULL DO NOTHING;
  INSERT INTO pins (kind, point, title, note, created_by, source, external_id, import_type)
  VALUES (
    'camp'::pin_kind,
    ST_SetSRID(ST_MakePoint(-73.8089247, 44.0602741), 4326)::geography,
    'Campsite',
    NULL,
    owner_id,
    'adk-import',
    '661',
    'primitive_sites'
  ) ON CONFLICT (source, external_id) WHERE source IS NOT NULL AND external_id IS NOT NULL DO NOTHING;
  INSERT INTO pins (kind, point, title, note, created_by, source, external_id, import_type)
  VALUES (
    'camp'::pin_kind,
    ST_SetSRID(ST_MakePoint(-73.9430052, 44.1311257), 4326)::geography,
    'Campsite',
    NULL,
    owner_id,
    'adk-import',
    '662',
    'primitive_sites'
  ) ON CONFLICT (source, external_id) WHERE source IS NOT NULL AND external_id IS NOT NULL DO NOTHING;
  INSERT INTO pins (kind, point, title, note, created_by, source, external_id, import_type)
  VALUES (
    'camp'::pin_kind,
    ST_SetSRID(ST_MakePoint(-74.2413566, 44.1835075), 4326)::geography,
    'Campsite',
    NULL,
    owner_id,
    'adk-import',
    '664',
    'primitive_sites'
  ) ON CONFLICT (source, external_id) WHERE source IS NOT NULL AND external_id IS NOT NULL DO NOTHING;
  INSERT INTO pins (kind, point, title, note, created_by, source, external_id, import_type)
  VALUES (
    'camp'::pin_kind,
    ST_SetSRID(ST_MakePoint(-73.9934824, 44.1133289), 4326)::geography,
    'Campsite',
    NULL,
    owner_id,
    'adk-import',
    '666',
    'primitive_sites'
  ) ON CONFLICT (source, external_id) WHERE source IS NOT NULL AND external_id IS NOT NULL DO NOTHING;
  INSERT INTO pins (kind, point, title, note, created_by, source, external_id, import_type)
  VALUES (
    'camp'::pin_kind,
    ST_SetSRID(ST_MakePoint(-73.9930069, 44.1134933), 4326)::geography,
    'Campsite',
    NULL,
    owner_id,
    'adk-import',
    '667',
    'primitive_sites'
  ) ON CONFLICT (source, external_id) WHERE source IS NOT NULL AND external_id IS NOT NULL DO NOTHING;
  INSERT INTO pins (kind, point, title, note, created_by, source, external_id, import_type)
  VALUES (
    'camp'::pin_kind,
    ST_SetSRID(ST_MakePoint(-73.9393362, 44.1535663), 4326)::geography,
    'Campsite',
    NULL,
    owner_id,
    'adk-import',
    '668',
    'primitive_sites'
  ) ON CONFLICT (source, external_id) WHERE source IS NOT NULL AND external_id IS NOT NULL DO NOTHING;
  INSERT INTO pins (kind, point, title, note, created_by, source, external_id, import_type)
  VALUES (
    'camp'::pin_kind,
    ST_SetSRID(ST_MakePoint(-73.9543799, 44.1465875), 4326)::geography,
    'Campsite',
    NULL,
    owner_id,
    'adk-import',
    '669',
    'primitive_sites'
  ) ON CONFLICT (source, external_id) WHERE source IS NOT NULL AND external_id IS NOT NULL DO NOTHING;
  INSERT INTO pins (kind, point, title, note, created_by, source, external_id, import_type)
  VALUES (
    'camp'::pin_kind,
    ST_SetSRID(ST_MakePoint(-73.9546684, 44.1448749), 4326)::geography,
    'Campsite',
    NULL,
    owner_id,
    'adk-import',
    '670',
    'primitive_sites'
  ) ON CONFLICT (source, external_id) WHERE source IS NOT NULL AND external_id IS NOT NULL DO NOTHING;
  INSERT INTO pins (kind, point, title, note, created_by, source, external_id, import_type)
  VALUES (
    'camp'::pin_kind,
    ST_SetSRID(ST_MakePoint(-73.9551506, 44.1145491), 4326)::geography,
    'Campsite',
    NULL,
    owner_id,
    'adk-import',
    '671',
    'primitive_sites'
  ) ON CONFLICT (source, external_id) WHERE source IS NOT NULL AND external_id IS NOT NULL DO NOTHING;
  INSERT INTO pins (kind, point, title, note, created_by, source, external_id, import_type)
  VALUES (
    'camp'::pin_kind,
    ST_SetSRID(ST_MakePoint(-73.9543999, 44.11415), 4326)::geography,
    'Campsite',
    NULL,
    owner_id,
    'adk-import',
    '672',
    'primitive_sites'
  ) ON CONFLICT (source, external_id) WHERE source IS NOT NULL AND external_id IS NOT NULL DO NOTHING;
  INSERT INTO pins (kind, point, title, note, created_by, source, external_id, import_type)
  VALUES (
    'camp'::pin_kind,
    ST_SetSRID(ST_MakePoint(-73.7497468, 44.0848325), 4326)::geography,
    'Campsite',
    NULL,
    owner_id,
    'adk-import',
    '673',
    'primitive_sites'
  ) ON CONFLICT (source, external_id) WHERE source IS NOT NULL AND external_id IS NOT NULL DO NOTHING;
  INSERT INTO pins (kind, point, title, note, created_by, source, external_id, import_type)
  VALUES (
    'camp'::pin_kind,
    ST_SetSRID(ST_MakePoint(-73.9788616, 44.1593535), 4326)::geography,
    'Campsite',
    NULL,
    owner_id,
    'adk-import',
    '674',
    'primitive_sites'
  ) ON CONFLICT (source, external_id) WHERE source IS NOT NULL AND external_id IS NOT NULL DO NOTHING;
  INSERT INTO pins (kind, point, title, note, created_by, source, external_id, import_type)
  VALUES (
    'camp'::pin_kind,
    ST_SetSRID(ST_MakePoint(-73.895828, 44.1153933), 4326)::geography,
    'Sno-bird',
    NULL,
    owner_id,
    'adk-import',
    '675',
    'primitive_sites'
  ) ON CONFLICT (source, external_id) WHERE source IS NOT NULL AND external_id IS NOT NULL DO NOTHING;
  INSERT INTO pins (kind, point, title, note, created_by, source, external_id, import_type)
  VALUES (
    'camp'::pin_kind,
    ST_SetSRID(ST_MakePoint(-73.85689, 44.1618136), 4326)::geography,
    'Campsite',
    NULL,
    owner_id,
    'adk-import',
    '676',
    'primitive_sites'
  ) ON CONFLICT (source, external_id) WHERE source IS NOT NULL AND external_id IS NOT NULL DO NOTHING;
  INSERT INTO pins (kind, point, title, note, created_by, source, external_id, import_type)
  VALUES (
    'camp'::pin_kind,
    ST_SetSRID(ST_MakePoint(-73.8573232, 44.1620887), 4326)::geography,
    'Campsite',
    NULL,
    owner_id,
    'adk-import',
    '677',
    'primitive_sites'
  ) ON CONFLICT (source, external_id) WHERE source IS NOT NULL AND external_id IS NOT NULL DO NOTHING;
  INSERT INTO pins (kind, point, title, note, created_by, source, external_id, import_type)
  VALUES (
    'camp'::pin_kind,
    ST_SetSRID(ST_MakePoint(-73.8573795, 44.1619867), 4326)::geography,
    'Campsite',
    NULL,
    owner_id,
    'adk-import',
    '678',
    'primitive_sites'
  ) ON CONFLICT (source, external_id) WHERE source IS NOT NULL AND external_id IS NOT NULL DO NOTHING;
  INSERT INTO pins (kind, point, title, note, created_by, source, external_id, import_type)
  VALUES (
    'camp'::pin_kind,
    ST_SetSRID(ST_MakePoint(-73.8647927, 44.1572769), 4326)::geography,
    'Campsite',
    NULL,
    owner_id,
    'adk-import',
    '679',
    'primitive_sites'
  ) ON CONFLICT (source, external_id) WHERE source IS NOT NULL AND external_id IS NOT NULL DO NOTHING;
  INSERT INTO pins (kind, point, title, note, created_by, source, external_id, import_type)
  VALUES (
    'camp'::pin_kind,
    ST_SetSRID(ST_MakePoint(-73.8647178, 44.1575667), 4326)::geography,
    'Campsite',
    NULL,
    owner_id,
    'adk-import',
    '680',
    'primitive_sites'
  ) ON CONFLICT (source, external_id) WHERE source IS NOT NULL AND external_id IS NOT NULL DO NOTHING;
  INSERT INTO pins (kind, point, title, note, created_by, source, external_id, import_type)
  VALUES (
    'camp'::pin_kind,
    ST_SetSRID(ST_MakePoint(-73.8639892, 44.1582656), 4326)::geography,
    'Campsite',
    NULL,
    owner_id,
    'adk-import',
    '681',
    'primitive_sites'
  ) ON CONFLICT (source, external_id) WHERE source IS NOT NULL AND external_id IS NOT NULL DO NOTHING;
  INSERT INTO pins (kind, point, title, note, created_by, source, external_id, import_type)
  VALUES (
    'camp'::pin_kind,
    ST_SetSRID(ST_MakePoint(-73.8838673, 44.1457956), 4326)::geography,
    'Campsite',
    NULL,
    owner_id,
    'adk-import',
    '682',
    'primitive_sites'
  ) ON CONFLICT (source, external_id) WHERE source IS NOT NULL AND external_id IS NOT NULL DO NOTHING;
  INSERT INTO pins (kind, point, title, note, created_by, source, external_id, import_type)
  VALUES (
    'camp'::pin_kind,
    ST_SetSRID(ST_MakePoint(-73.8843811, 44.1438113), 4326)::geography,
    'Campsite',
    NULL,
    owner_id,
    'adk-import',
    '683',
    'primitive_sites'
  ) ON CONFLICT (source, external_id) WHERE source IS NOT NULL AND external_id IS NOT NULL DO NOTHING;
  INSERT INTO pins (kind, point, title, note, created_by, source, external_id, import_type)
  VALUES (
    'camp'::pin_kind,
    ST_SetSRID(ST_MakePoint(-73.8991963, 44.1268339), 4326)::geography,
    'Campsite',
    NULL,
    owner_id,
    'adk-import',
    '684',
    'primitive_sites'
  ) ON CONFLICT (source, external_id) WHERE source IS NOT NULL AND external_id IS NOT NULL DO NOTHING;
  INSERT INTO pins (kind, point, title, note, created_by, source, external_id, import_type)
  VALUES (
    'camp'::pin_kind,
    ST_SetSRID(ST_MakePoint(-73.8991802, 44.1266308), 4326)::geography,
    'Campsite',
    NULL,
    owner_id,
    'adk-import',
    '685',
    'primitive_sites'
  ) ON CONFLICT (source, external_id) WHERE source IS NOT NULL AND external_id IS NOT NULL DO NOTHING;
  INSERT INTO pins (kind, point, title, note, created_by, source, external_id, import_type)
  VALUES (
    'camp'::pin_kind,
    ST_SetSRID(ST_MakePoint(-73.8998831, 44.1260138), 4326)::geography,
    'Campsite',
    NULL,
    owner_id,
    'adk-import',
    '686',
    'primitive_sites'
  ) ON CONFLICT (source, external_id) WHERE source IS NOT NULL AND external_id IS NOT NULL DO NOTHING;
  INSERT INTO pins (kind, point, title, note, created_by, source, external_id, import_type)
  VALUES (
    'camp'::pin_kind,
    ST_SetSRID(ST_MakePoint(-73.8506657, 44.155073), 4326)::geography,
    'Campsite',
    NULL,
    owner_id,
    'adk-import',
    '687',
    'primitive_sites'
  ) ON CONFLICT (source, external_id) WHERE source IS NOT NULL AND external_id IS NOT NULL DO NOTHING;
  INSERT INTO pins (kind, point, title, note, created_by, source, external_id, import_type)
  VALUES (
    'camp'::pin_kind,
    ST_SetSRID(ST_MakePoint(-73.9712779, 44.129049), 4326)::geography,
    'Campsite',
    NULL,
    owner_id,
    'adk-import',
    '688',
    'primitive_sites'
  ) ON CONFLICT (source, external_id) WHERE source IS NOT NULL AND external_id IS NOT NULL DO NOTHING;
  INSERT INTO pins (kind, point, title, note, created_by, source, external_id, import_type)
  VALUES (
    'camp'::pin_kind,
    ST_SetSRID(ST_MakePoint(-73.9434228, 44.1314126), 4326)::geography,
    'Campsite',
    NULL,
    owner_id,
    'adk-import',
    '689',
    'primitive_sites'
  ) ON CONFLICT (source, external_id) WHERE source IS NOT NULL AND external_id IS NOT NULL DO NOTHING;
  INSERT INTO pins (kind, point, title, note, created_by, source, external_id, import_type)
  VALUES (
    'camp'::pin_kind,
    ST_SetSRID(ST_MakePoint(-73.8171531, 44.1105126), 4326)::geography,
    'Campsite',
    NULL,
    owner_id,
    'adk-import',
    '693',
    'primitive_sites'
  ) ON CONFLICT (source, external_id) WHERE source IS NOT NULL AND external_id IS NOT NULL DO NOTHING;
  INSERT INTO pins (kind, point, title, note, created_by, source, external_id, import_type)
  VALUES (
    'camp'::pin_kind,
    ST_SetSRID(ST_MakePoint(-73.7311569, 44.1238069), 4326)::geography,
    'Campsite',
    NULL,
    owner_id,
    'adk-import',
    '698',
    'primitive_sites'
  ) ON CONFLICT (source, external_id) WHERE source IS NOT NULL AND external_id IS NOT NULL DO NOTHING;
  INSERT INTO pins (kind, point, title, note, created_by, source, external_id, import_type)
  VALUES (
    'camp'::pin_kind,
    ST_SetSRID(ST_MakePoint(-73.7321588, 44.1238209), 4326)::geography,
    'Campsite',
    NULL,
    owner_id,
    'adk-import',
    '699',
    'primitive_sites'
  ) ON CONFLICT (source, external_id) WHERE source IS NOT NULL AND external_id IS NOT NULL DO NOTHING;
  INSERT INTO pins (kind, point, title, note, created_by, source, external_id, import_type)
  VALUES (
    'camp'::pin_kind,
    ST_SetSRID(ST_MakePoint(-73.8232806, 44.1449319), 4326)::geography,
    'Campsite',
    NULL,
    owner_id,
    'adk-import',
    '702',
    'primitive_sites'
  ) ON CONFLICT (source, external_id) WHERE source IS NOT NULL AND external_id IS NOT NULL DO NOTHING;
  INSERT INTO pins (kind, point, title, note, created_by, source, external_id, import_type)
  VALUES (
    'camp'::pin_kind,
    ST_SetSRID(ST_MakePoint(-73.7140606, 44.0879937), 4326)::geography,
    'Campsite',
    NULL,
    owner_id,
    'adk-import',
    '706',
    'primitive_sites'
  ) ON CONFLICT (source, external_id) WHERE source IS NOT NULL AND external_id IS NOT NULL DO NOTHING;
  INSERT INTO pins (kind, point, title, note, created_by, source, external_id, import_type)
  VALUES (
    'camp'::pin_kind,
    ST_SetSRID(ST_MakePoint(-73.8090746, 44.0608854), 4326)::geography,
    'Campsite',
    NULL,
    owner_id,
    'adk-import',
    '707',
    'primitive_sites'
  ) ON CONFLICT (source, external_id) WHERE source IS NOT NULL AND external_id IS NOT NULL DO NOTHING;
  INSERT INTO pins (kind, point, title, note, created_by, source, external_id, import_type)
  VALUES (
    'camp'::pin_kind,
    ST_SetSRID(ST_MakePoint(-73.8056897, 44.0443871), 4326)::geography,
    'Campsite',
    NULL,
    owner_id,
    'adk-import',
    '708',
    'primitive_sites'
  ) ON CONFLICT (source, external_id) WHERE source IS NOT NULL AND external_id IS NOT NULL DO NOTHING;
  INSERT INTO pins (kind, point, title, note, created_by, source, external_id, import_type)
  VALUES (
    'camp'::pin_kind,
    ST_SetSRID(ST_MakePoint(-73.8057339, 44.0449183), 4326)::geography,
    'Campsite',
    NULL,
    owner_id,
    'adk-import',
    '709',
    'primitive_sites'
  ) ON CONFLICT (source, external_id) WHERE source IS NOT NULL AND external_id IS NOT NULL DO NOTHING;
  INSERT INTO pins (kind, point, title, note, created_by, source, external_id, import_type)
  VALUES (
    'camp'::pin_kind,
    ST_SetSRID(ST_MakePoint(-73.8057996, 44.0454466), 4326)::geography,
    'Campsite',
    NULL,
    owner_id,
    'adk-import',
    '710',
    'primitive_sites'
  ) ON CONFLICT (source, external_id) WHERE source IS NOT NULL AND external_id IS NOT NULL DO NOTHING;
  INSERT INTO pins (kind, point, title, note, created_by, source, external_id, import_type)
  VALUES (
    'camp'::pin_kind,
    ST_SetSRID(ST_MakePoint(-73.8280258, 44.1808748), 4326)::geography,
    'Campsite',
    NULL,
    owner_id,
    'adk-import',
    '711',
    'primitive_sites'
  ) ON CONFLICT (source, external_id) WHERE source IS NOT NULL AND external_id IS NOT NULL DO NOTHING;
  INSERT INTO pins (kind, point, title, note, created_by, source, external_id, import_type)
  VALUES (
    'camp'::pin_kind,
    ST_SetSRID(ST_MakePoint(-73.9138202, 44.1000361), 4326)::geography,
    'Campsite',
    NULL,
    owner_id,
    'adk-import',
    '712',
    'primitive_sites'
  ) ON CONFLICT (source, external_id) WHERE source IS NOT NULL AND external_id IS NOT NULL DO NOTHING;
  INSERT INTO pins (kind, point, title, note, created_by, source, external_id, import_type)
  VALUES (
    'camp'::pin_kind,
    ST_SetSRID(ST_MakePoint(-73.7508506, 44.1422608), 4326)::geography,
    'Campsite',
    NULL,
    owner_id,
    'adk-import',
    '713',
    'primitive_sites'
  ) ON CONFLICT (source, external_id) WHERE source IS NOT NULL AND external_id IS NOT NULL DO NOTHING;
  INSERT INTO pins (kind, point, title, note, created_by, source, external_id, import_type)
  VALUES (
    'camp'::pin_kind,
    ST_SetSRID(ST_MakePoint(-73.7516043, 44.141643), 4326)::geography,
    'Campsite',
    NULL,
    owner_id,
    'adk-import',
    '714',
    'primitive_sites'
  ) ON CONFLICT (source, external_id) WHERE source IS NOT NULL AND external_id IS NOT NULL DO NOTHING;
  INSERT INTO pins (kind, point, title, note, created_by, source, external_id, import_type)
  VALUES (
    'camp'::pin_kind,
    ST_SetSRID(ST_MakePoint(-73.7504831, 44.1412926), 4326)::geography,
    'Campsite',
    NULL,
    owner_id,
    'adk-import',
    '715',
    'primitive_sites'
  ) ON CONFLICT (source, external_id) WHERE source IS NOT NULL AND external_id IS NOT NULL DO NOTHING;
  INSERT INTO pins (kind, point, title, note, created_by, source, external_id, import_type)
  VALUES (
    'camp'::pin_kind,
    ST_SetSRID(ST_MakePoint(-73.749893, 44.1418605), 4326)::geography,
    'Campsite',
    NULL,
    owner_id,
    'adk-import',
    '716',
    'primitive_sites'
  ) ON CONFLICT (source, external_id) WHERE source IS NOT NULL AND external_id IS NOT NULL DO NOTHING;
  INSERT INTO pins (kind, point, title, note, created_by, source, external_id, import_type)
  VALUES (
    'camp'::pin_kind,
    ST_SetSRID(ST_MakePoint(-73.7500995, 44.141899), 4326)::geography,
    'Campsite',
    NULL,
    owner_id,
    'adk-import',
    '717',
    'primitive_sites'
  ) ON CONFLICT (source, external_id) WHERE source IS NOT NULL AND external_id IS NOT NULL DO NOTHING;
  INSERT INTO pins (kind, point, title, note, created_by, source, external_id, import_type)
  VALUES (
    'camp'::pin_kind,
    ST_SetSRID(ST_MakePoint(-74.2907514, 44.1978026), 4326)::geography,
    '#7',
    NULL,
    owner_id,
    'adk-import',
    '721',
    'primitive_sites'
  ) ON CONFLICT (source, external_id) WHERE source IS NOT NULL AND external_id IS NOT NULL DO NOTHING;
  INSERT INTO pins (kind, point, title, note, created_by, source, external_id, import_type)
  VALUES (
    'camp'::pin_kind,
    ST_SetSRID(ST_MakePoint(-74.2991061, 44.1967616), 4326)::geography,
    '#6',
    NULL,
    owner_id,
    'adk-import',
    '722',
    'primitive_sites'
  ) ON CONFLICT (source, external_id) WHERE source IS NOT NULL AND external_id IS NOT NULL DO NOTHING;
  INSERT INTO pins (kind, point, title, note, created_by, source, external_id, import_type)
  VALUES (
    'camp'::pin_kind,
    ST_SetSRID(ST_MakePoint(-74.282219, 44.1977249), 4326)::geography,
    '#8',
    NULL,
    owner_id,
    'adk-import',
    '724',
    'primitive_sites'
  ) ON CONFLICT (source, external_id) WHERE source IS NOT NULL AND external_id IS NOT NULL DO NOTHING;
  INSERT INTO pins (kind, point, title, note, created_by, source, external_id, import_type)
  VALUES (
    'camp'::pin_kind,
    ST_SetSRID(ST_MakePoint(-74.1835606, 44.1828022), 4326)::geography,
    'Campsite',
    NULL,
    owner_id,
    'adk-import',
    '726',
    'primitive_sites'
  ) ON CONFLICT (source, external_id) WHERE source IS NOT NULL AND external_id IS NOT NULL DO NOTHING;
  INSERT INTO pins (kind, point, title, note, created_by, source, external_id, import_type)
  VALUES (
    'camp'::pin_kind,
    ST_SetSRID(ST_MakePoint(-74.1833514, 44.1826848), 4326)::geography,
    'Campsite',
    NULL,
    owner_id,
    'adk-import',
    '727',
    'primitive_sites'
  ) ON CONFLICT (source, external_id) WHERE source IS NOT NULL AND external_id IS NOT NULL DO NOTHING;
  INSERT INTO pins (kind, point, title, note, created_by, source, external_id, import_type)
  VALUES (
    'camp'::pin_kind,
    ST_SetSRID(ST_MakePoint(-73.8622467, 44.1462806), 4326)::geography,
    'Campsite',
    NULL,
    owner_id,
    'adk-import',
    '728',
    'primitive_sites'
  ) ON CONFLICT (source, external_id) WHERE source IS NOT NULL AND external_id IS NOT NULL DO NOTHING;
  INSERT INTO pins (kind, point, title, note, created_by, source, external_id, import_type)
  VALUES (
    'camp'::pin_kind,
    ST_SetSRID(ST_MakePoint(-73.8622943, 44.1464832), 4326)::geography,
    'Campsite',
    NULL,
    owner_id,
    'adk-import',
    '729',
    'primitive_sites'
  ) ON CONFLICT (source, external_id) WHERE source IS NOT NULL AND external_id IS NOT NULL DO NOTHING;
  INSERT INTO pins (kind, point, title, note, created_by, source, external_id, import_type)
  VALUES (
    'camp'::pin_kind,
    ST_SetSRID(ST_MakePoint(-73.8625042, 44.1465857), 4326)::geography,
    'Campsite',
    NULL,
    owner_id,
    'adk-import',
    '730',
    'primitive_sites'
  ) ON CONFLICT (source, external_id) WHERE source IS NOT NULL AND external_id IS NOT NULL DO NOTHING;
  INSERT INTO pins (kind, point, title, note, created_by, source, external_id, import_type)
  VALUES (
    'camp'::pin_kind,
    ST_SetSRID(ST_MakePoint(-73.83312, 44.1777021), 4326)::geography,
    'Campsite',
    NULL,
    owner_id,
    'adk-import',
    '731',
    'primitive_sites'
  ) ON CONFLICT (source, external_id) WHERE source IS NOT NULL AND external_id IS NOT NULL DO NOTHING;
  INSERT INTO pins (kind, point, title, note, created_by, source, external_id, import_type)
  VALUES (
    'camp'::pin_kind,
    ST_SetSRID(ST_MakePoint(-74.3073451, 44.1980426), 4326)::geography,
    '#4',
    NULL,
    owner_id,
    'adk-import',
    '732',
    'primitive_sites'
  ) ON CONFLICT (source, external_id) WHERE source IS NOT NULL AND external_id IS NOT NULL DO NOTHING;
  INSERT INTO pins (kind, point, title, note, created_by, source, external_id, import_type)
  VALUES (
    'camp'::pin_kind,
    ST_SetSRID(ST_MakePoint(-74.3811177, 44.0075206), 4326)::geography,
    'Campsite',
    NULL,
    owner_id,
    'adk-import',
    '736',
    'primitive_sites'
  ) ON CONFLICT (source, external_id) WHERE source IS NOT NULL AND external_id IS NOT NULL DO NOTHING;
  INSERT INTO pins (kind, point, title, note, created_by, source, external_id, import_type)
  VALUES (
    'camp'::pin_kind,
    ST_SetSRID(ST_MakePoint(-74.0531432, 44.1476819), 4326)::geography,
    'Campsite',
    NULL,
    owner_id,
    'adk-import',
    '737',
    'primitive_sites'
  ) ON CONFLICT (source, external_id) WHERE source IS NOT NULL AND external_id IS NOT NULL DO NOTHING;
  INSERT INTO pins (kind, point, title, note, created_by, source, external_id, import_type)
  VALUES (
    'camp'::pin_kind,
    ST_SetSRID(ST_MakePoint(-73.8490193, 44.1614993), 4326)::geography,
    'Campsite',
    NULL,
    owner_id,
    'adk-import',
    '738',
    'primitive_sites'
  ) ON CONFLICT (source, external_id) WHERE source IS NOT NULL AND external_id IS NOT NULL DO NOTHING;
  INSERT INTO pins (kind, point, title, note, created_by, source, external_id, import_type)
  VALUES (
    'camp'::pin_kind,
    ST_SetSRID(ST_MakePoint(-73.7180262, 44.1087311), 4326)::geography,
    'Campsite',
    NULL,
    owner_id,
    'adk-import',
    '740',
    'primitive_sites'
  ) ON CONFLICT (source, external_id) WHERE source IS NOT NULL AND external_id IS NOT NULL DO NOTHING;
  INSERT INTO pins (kind, point, title, note, created_by, source, external_id, import_type)
  VALUES (
    'camp'::pin_kind,
    ST_SetSRID(ST_MakePoint(-73.7253365, 44.1017038), 4326)::geography,
    'Lillypad Pond campsite',
    NULL,
    owner_id,
    'adk-import',
    '741',
    'primitive_sites'
  ) ON CONFLICT (source, external_id) WHERE source IS NOT NULL AND external_id IS NOT NULL DO NOTHING;
  INSERT INTO pins (kind, point, title, note, created_by, source, external_id, import_type)
  VALUES (
    'camp'::pin_kind,
    ST_SetSRID(ST_MakePoint(-73.7110528, 44.1127706), 4326)::geography,
    'Campsite',
    NULL,
    owner_id,
    'adk-import',
    '742',
    'primitive_sites'
  ) ON CONFLICT (source, external_id) WHERE source IS NOT NULL AND external_id IS NOT NULL DO NOTHING;
  INSERT INTO pins (kind, point, title, note, created_by, source, external_id, import_type)
  VALUES (
    'camp'::pin_kind,
    ST_SetSRID(ST_MakePoint(-73.7094005, 44.1128907), 4326)::geography,
    'Campsite',
    NULL,
    owner_id,
    'adk-import',
    '743',
    'primitive_sites'
  ) ON CONFLICT (source, external_id) WHERE source IS NOT NULL AND external_id IS NOT NULL DO NOTHING;
  INSERT INTO pins (kind, point, title, note, created_by, source, external_id, import_type)
  VALUES (
    'camp'::pin_kind,
    ST_SetSRID(ST_MakePoint(-73.7390596, 44.093141), 4326)::geography,
    'Designated Campsite',
    NULL,
    owner_id,
    'adk-import',
    '744',
    'primitive_sites'
  ) ON CONFLICT (source, external_id) WHERE source IS NOT NULL AND external_id IS NOT NULL DO NOTHING;
  INSERT INTO pins (kind, point, title, note, created_by, source, external_id, import_type)
  VALUES (
    'camp'::pin_kind,
    ST_SetSRID(ST_MakePoint(-73.7354413, 44.0942718), 4326)::geography,
    'Designated Campsite',
    NULL,
    owner_id,
    'adk-import',
    '745',
    'primitive_sites'
  ) ON CONFLICT (source, external_id) WHERE source IS NOT NULL AND external_id IS NOT NULL DO NOTHING;
  INSERT INTO pins (kind, point, title, note, created_by, source, external_id, import_type)
  VALUES (
    'camp'::pin_kind,
    ST_SetSRID(ST_MakePoint(-73.8777593, 44.0616839), 4326)::geography,
    'Camping site',
    NULL,
    owner_id,
    'adk-import',
    '747',
    'primitive_sites'
  ) ON CONFLICT (source, external_id) WHERE source IS NOT NULL AND external_id IS NOT NULL DO NOTHING;
  INSERT INTO pins (kind, point, title, note, created_by, source, external_id, import_type)
  VALUES (
    'camp'::pin_kind,
    ST_SetSRID(ST_MakePoint(-74.1881122, 44.4507315), 4326)::geography,
    'Campsite',
    NULL,
    owner_id,
    'adk-import',
    '748',
    'primitive_sites'
  ) ON CONFLICT (source, external_id) WHERE source IS NOT NULL AND external_id IS NOT NULL DO NOTHING;
  INSERT INTO pins (kind, point, title, note, created_by, source, external_id, import_type)
  VALUES (
    'camp'::pin_kind,
    ST_SetSRID(ST_MakePoint(-74.3161129, 44.3738065), 4326)::geography,
    'Campsite',
    NULL,
    owner_id,
    'adk-import',
    '757',
    'primitive_sites'
  ) ON CONFLICT (source, external_id) WHERE source IS NOT NULL AND external_id IS NOT NULL DO NOTHING;
  INSERT INTO pins (kind, point, title, note, created_by, source, external_id, import_type)
  VALUES (
    'camp'::pin_kind,
    ST_SetSRID(ST_MakePoint(-74.2873741, 44.3927465), 4326)::geography,
    'Campsite',
    NULL,
    owner_id,
    'adk-import',
    '765',
    'primitive_sites'
  ) ON CONFLICT (source, external_id) WHERE source IS NOT NULL AND external_id IS NOT NULL DO NOTHING;
  INSERT INTO pins (kind, point, title, note, created_by, source, external_id, import_type)
  VALUES (
    'camp'::pin_kind,
    ST_SetSRID(ST_MakePoint(-74.2848206, 44.3968555), 4326)::geography,
    'Campsite',
    NULL,
    owner_id,
    'adk-import',
    '767',
    'primitive_sites'
  ) ON CONFLICT (source, external_id) WHERE source IS NOT NULL AND external_id IS NOT NULL DO NOTHING;
  INSERT INTO pins (kind, point, title, note, created_by, source, external_id, import_type)
  VALUES (
    'camp'::pin_kind,
    ST_SetSRID(ST_MakePoint(-74.352839, 44.3169375), 4326)::geography,
    'Campsite',
    NULL,
    owner_id,
    'adk-import',
    '803',
    'primitive_sites'
  ) ON CONFLICT (source, external_id) WHERE source IS NOT NULL AND external_id IS NOT NULL DO NOTHING;
  INSERT INTO pins (kind, point, title, note, created_by, source, external_id, import_type)
  VALUES (
    'camp'::pin_kind,
    ST_SetSRID(ST_MakePoint(-74.375913, 44.3614233), 4326)::geography,
    'Campsite',
    NULL,
    owner_id,
    'adk-import',
    '828',
    'primitive_sites'
  ) ON CONFLICT (source, external_id) WHERE source IS NOT NULL AND external_id IS NOT NULL DO NOTHING;
  INSERT INTO pins (kind, point, title, note, created_by, source, external_id, import_type)
  VALUES (
    'camp'::pin_kind,
    ST_SetSRID(ST_MakePoint(-74.4046593, 44.3388263), 4326)::geography,
    'Campsite',
    NULL,
    owner_id,
    'adk-import',
    '831',
    'primitive_sites'
  ) ON CONFLICT (source, external_id) WHERE source IS NOT NULL AND external_id IS NOT NULL DO NOTHING;
  INSERT INTO pins (kind, point, title, note, created_by, source, external_id, import_type)
  VALUES (
    'camp'::pin_kind,
    ST_SetSRID(ST_MakePoint(-74.3627493, 44.3587528), 4326)::geography,
    'Campsite',
    NULL,
    owner_id,
    'adk-import',
    '844',
    'primitive_sites'
  ) ON CONFLICT (source, external_id) WHERE source IS NOT NULL AND external_id IS NOT NULL DO NOTHING;
  INSERT INTO pins (kind, point, title, note, created_by, source, external_id, import_type)
  VALUES (
    'camp'::pin_kind,
    ST_SetSRID(ST_MakePoint(-74.36317, 44.3626631), 4326)::geography,
    'Campsite',
    NULL,
    owner_id,
    'adk-import',
    '845',
    'primitive_sites'
  ) ON CONFLICT (source, external_id) WHERE source IS NOT NULL AND external_id IS NOT NULL DO NOTHING;
  INSERT INTO pins (kind, point, title, note, created_by, source, external_id, import_type)
  VALUES (
    'camp'::pin_kind,
    ST_SetSRID(ST_MakePoint(-74.3692524, 44.365499), 4326)::geography,
    'Campsite',
    NULL,
    owner_id,
    'adk-import',
    '846',
    'primitive_sites'
  ) ON CONFLICT (source, external_id) WHERE source IS NOT NULL AND external_id IS NOT NULL DO NOTHING;
  INSERT INTO pins (kind, point, title, note, created_by, source, external_id, import_type)
  VALUES (
    'camp'::pin_kind,
    ST_SetSRID(ST_MakePoint(-74.4019771, 44.3573471), 4326)::geography,
    'Campsite',
    NULL,
    owner_id,
    'adk-import',
    '850',
    'primitive_sites'
  ) ON CONFLICT (source, external_id) WHERE source IS NOT NULL AND external_id IS NOT NULL DO NOTHING;
  INSERT INTO pins (kind, point, title, note, created_by, source, external_id, import_type)
  VALUES (
    'camp'::pin_kind,
    ST_SetSRID(ST_MakePoint(-74.3974495, 44.3529898), 4326)::geography,
    'Campsite',
    NULL,
    owner_id,
    'adk-import',
    '852',
    'primitive_sites'
  ) ON CONFLICT (source, external_id) WHERE source IS NOT NULL AND external_id IS NOT NULL DO NOTHING;
  INSERT INTO pins (kind, point, title, note, created_by, source, external_id, import_type)
  VALUES (
    'camp'::pin_kind,
    ST_SetSRID(ST_MakePoint(-74.4111395, 44.3481258), 4326)::geography,
    'Campsite',
    NULL,
    owner_id,
    'adk-import',
    '856',
    'primitive_sites'
  ) ON CONFLICT (source, external_id) WHERE source IS NOT NULL AND external_id IS NOT NULL DO NOTHING;
  INSERT INTO pins (kind, point, title, note, created_by, source, external_id, import_type)
  VALUES (
    'camp'::pin_kind,
    ST_SetSRID(ST_MakePoint(-74.4052172, 44.3585591), 4326)::geography,
    'Campsite',
    NULL,
    owner_id,
    'adk-import',
    '858',
    'primitive_sites'
  ) ON CONFLICT (source, external_id) WHERE source IS NOT NULL AND external_id IS NOT NULL DO NOTHING;
  INSERT INTO pins (kind, point, title, note, created_by, source, external_id, import_type)
  VALUES (
    'camp'::pin_kind,
    ST_SetSRID(ST_MakePoint(-73.7305245, 44.1261417), 4326)::geography,
    'Campsite',
    NULL,
    owner_id,
    'adk-import',
    '870',
    'primitive_sites'
  ) ON CONFLICT (source, external_id) WHERE source IS NOT NULL AND external_id IS NOT NULL DO NOTHING;
  INSERT INTO pins (kind, point, title, note, created_by, source, external_id, import_type)
  VALUES (
    'camp'::pin_kind,
    ST_SetSRID(ST_MakePoint(-73.7508799, 44.1415555), 4326)::geography,
    'Campsite',
    NULL,
    owner_id,
    'adk-import',
    '873',
    'primitive_sites'
  ) ON CONFLICT (source, external_id) WHERE source IS NOT NULL AND external_id IS NOT NULL DO NOTHING;
  INSERT INTO pins (kind, point, title, note, created_by, source, external_id, import_type)
  VALUES (
    'camp'::pin_kind,
    ST_SetSRID(ST_MakePoint(-73.7509625, 44.1422136), 4326)::geography,
    'Campsite',
    NULL,
    owner_id,
    'adk-import',
    '874',
    'primitive_sites'
  ) ON CONFLICT (source, external_id) WHERE source IS NOT NULL AND external_id IS NOT NULL DO NOTHING;
  INSERT INTO pins (kind, point, title, note, created_by, source, external_id, import_type)
  VALUES (
    'camp'::pin_kind,
    ST_SetSRID(ST_MakePoint(-74.4850625, 44.2132495), 4326)::geography,
    'Campsite',
    NULL,
    owner_id,
    'adk-import',
    '875',
    'primitive_sites'
  ) ON CONFLICT (source, external_id) WHERE source IS NOT NULL AND external_id IS NOT NULL DO NOTHING;
  INSERT INTO pins (kind, point, title, note, created_by, source, external_id, import_type)
  VALUES (
    'camp'::pin_kind,
    ST_SetSRID(ST_MakePoint(-74.4849338, 44.2109733), 4326)::geography,
    'Campsite',
    NULL,
    owner_id,
    'adk-import',
    '876',
    'primitive_sites'
  ) ON CONFLICT (source, external_id) WHERE source IS NOT NULL AND external_id IS NOT NULL DO NOTHING;
  INSERT INTO pins (kind, point, title, note, created_by, source, external_id, import_type)
  VALUES (
    'camp'::pin_kind,
    ST_SetSRID(ST_MakePoint(-74.4851913, 44.2076049), 4326)::geography,
    'Campsite',
    NULL,
    owner_id,
    'adk-import',
    '877',
    'primitive_sites'
  ) ON CONFLICT (source, external_id) WHERE source IS NOT NULL AND external_id IS NOT NULL DO NOTHING;
  INSERT INTO pins (kind, point, title, note, created_by, source, external_id, import_type)
  VALUES (
    'camp'::pin_kind,
    ST_SetSRID(ST_MakePoint(-74.4870152, 44.2027442), 4326)::geography,
    'Campsite',
    NULL,
    owner_id,
    'adk-import',
    '878',
    'primitive_sites'
  ) ON CONFLICT (source, external_id) WHERE source IS NOT NULL AND external_id IS NOT NULL DO NOTHING;
  INSERT INTO pins (kind, point, title, note, created_by, source, external_id, import_type)
  VALUES (
    'camp'::pin_kind,
    ST_SetSRID(ST_MakePoint(-74.5349262, 44.1578092), 4326)::geography,
    'Campsite',
    NULL,
    owner_id,
    'adk-import',
    '879',
    'primitive_sites'
  ) ON CONFLICT (source, external_id) WHERE source IS NOT NULL AND external_id IS NOT NULL DO NOTHING;
  INSERT INTO pins (kind, point, title, note, created_by, source, external_id, import_type)
  VALUES (
    'camp'::pin_kind,
    ST_SetSRID(ST_MakePoint(-74.5342913, 44.1546853), 4326)::geography,
    'Campsite',
    NULL,
    owner_id,
    'adk-import',
    '880',
    'primitive_sites'
  ) ON CONFLICT (source, external_id) WHERE source IS NOT NULL AND external_id IS NOT NULL DO NOTHING;
  INSERT INTO pins (kind, point, title, note, created_by, source, external_id, import_type)
  VALUES (
    'camp'::pin_kind,
    ST_SetSRID(ST_MakePoint(-74.5349565, 44.1372864), 4326)::geography,
    'Campsite',
    NULL,
    owner_id,
    'adk-import',
    '881',
    'primitive_sites'
  ) ON CONFLICT (source, external_id) WHERE source IS NOT NULL AND external_id IS NOT NULL DO NOTHING;
  INSERT INTO pins (kind, point, title, note, created_by, source, external_id, import_type)
  VALUES (
    'camp'::pin_kind,
    ST_SetSRID(ST_MakePoint(-74.5380893, 44.1354538), 4326)::geography,
    'Campsite',
    NULL,
    owner_id,
    'adk-import',
    '882',
    'primitive_sites'
  ) ON CONFLICT (source, external_id) WHERE source IS NOT NULL AND external_id IS NOT NULL DO NOTHING;
  INSERT INTO pins (kind, point, title, note, created_by, source, external_id, import_type)
  VALUES (
    'camp'::pin_kind,
    ST_SetSRID(ST_MakePoint(-74.5374242, 44.1336828), 4326)::geography,
    'Campsite',
    NULL,
    owner_id,
    'adk-import',
    '883',
    'primitive_sites'
  ) ON CONFLICT (source, external_id) WHERE source IS NOT NULL AND external_id IS NOT NULL DO NOTHING;
  INSERT INTO pins (kind, point, title, note, created_by, source, external_id, import_type)
  VALUES (
    'camp'::pin_kind,
    ST_SetSRID(ST_MakePoint(-74.5646539, 44.1635522), 4326)::geography,
    'Campsite',
    NULL,
    owner_id,
    'adk-import',
    '884',
    'primitive_sites'
  ) ON CONFLICT (source, external_id) WHERE source IS NOT NULL AND external_id IS NOT NULL DO NOTHING;
  INSERT INTO pins (kind, point, title, note, created_by, source, external_id, import_type)
  VALUES (
    'camp'::pin_kind,
    ST_SetSRID(ST_MakePoint(-74.0558212, 44.1148316), 4326)::geography,
    'Campsite',
    NULL,
    owner_id,
    'adk-import',
    '905',
    'primitive_sites'
  ) ON CONFLICT (source, external_id) WHERE source IS NOT NULL AND external_id IS NOT NULL DO NOTHING;
  INSERT INTO pins (kind, point, title, note, created_by, source, external_id, import_type)
  VALUES (
    'camp'::pin_kind,
    ST_SetSRID(ST_MakePoint(-74.1696224, 44.1770859), 4326)::geography,
    'Campsite',
    NULL,
    owner_id,
    'adk-import',
    '908',
    'primitive_sites'
  ) ON CONFLICT (source, external_id) WHERE source IS NOT NULL AND external_id IS NOT NULL DO NOTHING;
  INSERT INTO pins (kind, point, title, note, created_by, source, external_id, import_type)
  VALUES (
    'camp'::pin_kind,
    ST_SetSRID(ST_MakePoint(-74.1708267, 44.1769606), 4326)::geography,
    'Campsite',
    NULL,
    owner_id,
    'adk-import',
    '909',
    'primitive_sites'
  ) ON CONFLICT (source, external_id) WHERE source IS NOT NULL AND external_id IS NOT NULL DO NOTHING;
  INSERT INTO pins (kind, point, title, note, created_by, source, external_id, import_type)
  VALUES (
    'camp'::pin_kind,
    ST_SetSRID(ST_MakePoint(-74.1584373, 44.321661), 4326)::geography,
    'The Mark Twain Camp',
    NULL,
    owner_id,
    'adk-import',
    '910',
    'primitive_sites'
  ) ON CONFLICT (source, external_id) WHERE source IS NOT NULL AND external_id IS NOT NULL DO NOTHING;
  INSERT INTO pins (kind, point, title, note, created_by, source, external_id, import_type)
  VALUES (
    'trailhead'::pin_kind,
    ST_SetSRID(ST_MakePoint(-73.8163314, 44.1888713), 4326)::geography,
    'Garden Trail Register',
    NULL,
    owner_id,
    'adk-import',
    '954',
    'trailheads'
  ) ON CONFLICT (source, external_id) WHERE source IS NOT NULL AND external_id IS NOT NULL DO NOTHING;
  INSERT INTO pins (kind, point, title, note, created_by, source, external_id, import_type)
  VALUES (
    'trailhead'::pin_kind,
    ST_SetSRID(ST_MakePoint(-74.4449059, 44.3372909), 4326)::geography,
    'Floodwood Mountain Trailhead Sign',
    NULL,
    owner_id,
    'adk-import',
    '956',
    'trailheads'
  ) ON CONFLICT (source, external_id) WHERE source IS NOT NULL AND external_id IS NOT NULL DO NOTHING;
  INSERT INTO pins (kind, point, title, note, created_by, source, external_id, import_type)
  VALUES (
    'trailhead'::pin_kind,
    ST_SetSRID(ST_MakePoint(-73.7236116, 44.1273552), 4326)::geography,
    'Sunshine City trailhead register',
    NULL,
    owner_id,
    'adk-import',
    '958',
    'trailheads'
  ) ON CONFLICT (source, external_id) WHERE source IS NOT NULL AND external_id IS NOT NULL DO NOTHING;
  INSERT INTO pins (kind, point, title, note, created_by, source, external_id, import_type)
  VALUES (
    'view'::pin_kind,
    ST_SetSRID(ST_MakePoint(-74.58853, 44.2046262), 4326)::geography,
    'Mount Arab',
    NULL,
    owner_id,
    'adk-import',
    '963',
    'viewpoints'
  ) ON CONFLICT (source, external_id) WHERE source IS NOT NULL AND external_id IS NOT NULL DO NOTHING;
  INSERT INTO pins (kind, point, title, note, created_by, source, external_id, import_type)
  VALUES (
    'view'::pin_kind,
    ST_SetSRID(ST_MakePoint(-73.9292171, 44.1405071), 4326)::geography,
    'Indian Falls Lookout',
    NULL,
    owner_id,
    'adk-import',
    '964',
    'viewpoints'
  ) ON CONFLICT (source, external_id) WHERE source IS NOT NULL AND external_id IS NOT NULL DO NOTHING;
  INSERT INTO pins (kind, point, title, note, created_by, source, external_id, import_type)
  VALUES (
    'view'::pin_kind,
    ST_SetSRID(ST_MakePoint(-73.5067209, 44.4004678), 4326)::geography,
    'Viewpoint',
    NULL,
    owner_id,
    'adk-import',
    '965',
    'viewpoints'
  ) ON CONFLICT (source, external_id) WHERE source IS NOT NULL AND external_id IS NOT NULL DO NOTHING;
  INSERT INTO pins (kind, point, title, note, created_by, source, external_id, import_type)
  VALUES (
    'view'::pin_kind,
    ST_SetSRID(ST_MakePoint(-73.5156853, 44.4010406), 4326)::geography,
    'Viewpoint',
    NULL,
    owner_id,
    'adk-import',
    '966',
    'viewpoints'
  ) ON CONFLICT (source, external_id) WHERE source IS NOT NULL AND external_id IS NOT NULL DO NOTHING;
  INSERT INTO pins (kind, point, title, note, created_by, source, external_id, import_type)
  VALUES (
    'view'::pin_kind,
    ST_SetSRID(ST_MakePoint(-74.055717, 44.1986092), 4326)::geography,
    'Wanika Falls',
    NULL,
    owner_id,
    'adk-import',
    '967',
    'viewpoints'
  ) ON CONFLICT (source, external_id) WHERE source IS NOT NULL AND external_id IS NOT NULL DO NOTHING;
  INSERT INTO pins (kind, point, title, note, created_by, source, external_id, import_type)
  VALUES (
    'view'::pin_kind,
    ST_SetSRID(ST_MakePoint(-74.2605921, 44.4335961), 4326)::geography,
    'Viewpoint',
    NULL,
    owner_id,
    'adk-import',
    '968',
    'viewpoints'
  ) ON CONFLICT (source, external_id) WHERE source IS NOT NULL AND external_id IS NOT NULL DO NOTHING;
  INSERT INTO pins (kind, point, title, note, created_by, source, external_id, import_type)
  VALUES (
    'view'::pin_kind,
    ST_SetSRID(ST_MakePoint(-73.6713122, 44.1573294), 4326)::geography,
    'Viewpoint',
    NULL,
    owner_id,
    'adk-import',
    '969',
    'viewpoints'
  ) ON CONFLICT (source, external_id) WHERE source IS NOT NULL AND external_id IS NOT NULL DO NOTHING;
  INSERT INTO pins (kind, point, title, note, created_by, source, external_id, import_type)
  VALUES (
    'view'::pin_kind,
    ST_SetSRID(ST_MakePoint(-74.0390129, 44.3310339), 4326)::geography,
    'Viewpoint',
    NULL,
    owner_id,
    'adk-import',
    '970',
    'viewpoints'
  ) ON CONFLICT (source, external_id) WHERE source IS NOT NULL AND external_id IS NOT NULL DO NOTHING;
  INSERT INTO pins (kind, point, title, note, created_by, source, external_id, import_type)
  VALUES (
    'view'::pin_kind,
    ST_SetSRID(ST_MakePoint(-74.0335315, 44.3351388), 4326)::geography,
    'Viewpoint',
    NULL,
    owner_id,
    'adk-import',
    '971',
    'viewpoints'
  ) ON CONFLICT (source, external_id) WHERE source IS NOT NULL AND external_id IS NOT NULL DO NOTHING;
  INSERT INTO pins (kind, point, title, note, created_by, source, external_id, import_type)
  VALUES (
    'view'::pin_kind,
    ST_SetSRID(ST_MakePoint(-74.0322541, 44.3361415), 4326)::geography,
    'Viewpoint',
    NULL,
    owner_id,
    'adk-import',
    '972',
    'viewpoints'
  ) ON CONFLICT (source, external_id) WHERE source IS NOT NULL AND external_id IS NOT NULL DO NOTHING;
  INSERT INTO pins (kind, point, title, note, created_by, source, external_id, import_type)
  VALUES (
    'view'::pin_kind,
    ST_SetSRID(ST_MakePoint(-74.0325745, 44.3362543), 4326)::geography,
    'Viewpoint',
    NULL,
    owner_id,
    'adk-import',
    '973',
    'viewpoints'
  ) ON CONFLICT (source, external_id) WHERE source IS NOT NULL AND external_id IS NOT NULL DO NOTHING;
  INSERT INTO pins (kind, point, title, note, created_by, source, external_id, import_type)
  VALUES (
    'view'::pin_kind,
    ST_SetSRID(ST_MakePoint(-74.3307484, 44.4087794), 4326)::geography,
    'Viewpoint',
    NULL,
    owner_id,
    'adk-import',
    '974',
    'viewpoints'
  ) ON CONFLICT (source, external_id) WHERE source IS NOT NULL AND external_id IS NOT NULL DO NOTHING;
  INSERT INTO pins (kind, point, title, note, created_by, source, external_id, import_type)
  VALUES (
    'view'::pin_kind,
    ST_SetSRID(ST_MakePoint(-73.8564315, 44.211956), 4326)::geography,
    'Viewpoint',
    NULL,
    owner_id,
    'adk-import',
    '975',
    'viewpoints'
  ) ON CONFLICT (source, external_id) WHERE source IS NOT NULL AND external_id IS NOT NULL DO NOTHING;
  INSERT INTO pins (kind, point, title, note, created_by, source, external_id, import_type)
  VALUES (
    'view'::pin_kind,
    ST_SetSRID(ST_MakePoint(-73.9727204, 44.1155011), 4326)::geography,
    'Viewpoint',
    NULL,
    owner_id,
    'adk-import',
    '976',
    'viewpoints'
  ) ON CONFLICT (source, external_id) WHERE source IS NOT NULL AND external_id IS NOT NULL DO NOTHING;
  INSERT INTO pins (kind, point, title, note, created_by, source, external_id, import_type)
  VALUES (
    'view'::pin_kind,
    ST_SetSRID(ST_MakePoint(-73.9724613, 44.1150284), 4326)::geography,
    'Viewpoint',
    NULL,
    owner_id,
    'adk-import',
    '977',
    'viewpoints'
  ) ON CONFLICT (source, external_id) WHERE source IS NOT NULL AND external_id IS NOT NULL DO NOTHING;
  INSERT INTO pins (kind, point, title, note, created_by, source, external_id, import_type)
  VALUES (
    'view'::pin_kind,
    ST_SetSRID(ST_MakePoint(-73.9362629, 44.1111584), 4326)::geography,
    'Viewpoint',
    NULL,
    owner_id,
    'adk-import',
    '978',
    'viewpoints'
  ) ON CONFLICT (source, external_id) WHERE source IS NOT NULL AND external_id IS NOT NULL DO NOTHING;
  INSERT INTO pins (kind, point, title, note, created_by, source, external_id, import_type)
  VALUES (
    'view'::pin_kind,
    ST_SetSRID(ST_MakePoint(-73.7569187, 44.0664198), 4326)::geography,
    'Great Slide Lookout',
    NULL,
    owner_id,
    'adk-import',
    '979',
    'viewpoints'
  ) ON CONFLICT (source, external_id) WHERE source IS NOT NULL AND external_id IS NOT NULL DO NOTHING;
  INSERT INTO pins (kind, point, title, note, created_by, source, external_id, import_type)
  VALUES (
    'view'::pin_kind,
    ST_SetSRID(ST_MakePoint(-73.9397822, 44.0709706), 4326)::geography,
    'Allen Lookout North',
    NULL,
    owner_id,
    'adk-import',
    '980',
    'viewpoints'
  ) ON CONFLICT (source, external_id) WHERE source IS NOT NULL AND external_id IS NOT NULL DO NOTHING;
  INSERT INTO pins (kind, point, title, note, created_by, source, external_id, import_type)
  VALUES (
    'view'::pin_kind,
    ST_SetSRID(ST_MakePoint(-73.9673623, 44.1840536), 4326)::geography,
    'Roger''s Lookout',
    NULL,
    owner_id,
    'adk-import',
    '981',
    'viewpoints'
  ) ON CONFLICT (source, external_id) WHERE source IS NOT NULL AND external_id IS NOT NULL DO NOTHING;
  INSERT INTO pins (kind, point, title, note, created_by, source, external_id, import_type)
  VALUES (
    'view'::pin_kind,
    ST_SetSRID(ST_MakePoint(-73.9795851, 44.1593353), 4326)::geography,
    'MacIntyre Falls Lookout',
    NULL,
    owner_id,
    'adk-import',
    '982',
    'viewpoints'
  ) ON CONFLICT (source, external_id) WHERE source IS NOT NULL AND external_id IS NOT NULL DO NOTHING;
  INSERT INTO pins (kind, point, title, note, created_by, source, external_id, import_type)
  VALUES (
    'view'::pin_kind,
    ST_SetSRID(ST_MakePoint(-74.0333908, 44.135277), 4326)::geography,
    'Summit Rock',
    NULL,
    owner_id,
    'adk-import',
    '983',
    'viewpoints'
  ) ON CONFLICT (source, external_id) WHERE source IS NOT NULL AND external_id IS NOT NULL DO NOTHING;
  INSERT INTO pins (kind, point, title, note, created_by, source, external_id, import_type)
  VALUES (
    'view'::pin_kind,
    ST_SetSRID(ST_MakePoint(-73.8891154, 44.1182607), 4326)::geography,
    'Viewpoint',
    NULL,
    owner_id,
    'adk-import',
    '984',
    'viewpoints'
  ) ON CONFLICT (source, external_id) WHERE source IS NOT NULL AND external_id IS NOT NULL DO NOTHING;
  INSERT INTO pins (kind, point, title, note, created_by, source, external_id, import_type)
  VALUES (
    'view'::pin_kind,
    ST_SetSRID(ST_MakePoint(-73.8864963, 44.1215362), 4326)::geography,
    'Viewpoint',
    NULL,
    owner_id,
    'adk-import',
    '985',
    'viewpoints'
  ) ON CONFLICT (source, external_id) WHERE source IS NOT NULL AND external_id IS NOT NULL DO NOTHING;
  INSERT INTO pins (kind, point, title, note, created_by, source, external_id, import_type)
  VALUES (
    'view'::pin_kind,
    ST_SetSRID(ST_MakePoint(-73.87382, 44.1257404), 4326)::geography,
    'Viewpoint',
    NULL,
    owner_id,
    'adk-import',
    '986',
    'viewpoints'
  ) ON CONFLICT (source, external_id) WHERE source IS NOT NULL AND external_id IS NOT NULL DO NOTHING;
  INSERT INTO pins (kind, point, title, note, created_by, source, external_id, import_type)
  VALUES (
    'view'::pin_kind,
    ST_SetSRID(ST_MakePoint(-74.1306929, 44.0831775), 4326)::geography,
    'Viewpoint',
    NULL,
    owner_id,
    'adk-import',
    '987',
    'viewpoints'
  ) ON CONFLICT (source, external_id) WHERE source IS NOT NULL AND external_id IS NOT NULL DO NOTHING;
  INSERT INTO pins (kind, point, title, note, created_by, source, external_id, import_type)
  VALUES (
    'view'::pin_kind,
    ST_SetSRID(ST_MakePoint(-74.0822236, 44.2685301), 4326)::geography,
    'Viewpoint',
    NULL,
    owner_id,
    'adk-import',
    '988',
    'viewpoints'
  ) ON CONFLICT (source, external_id) WHERE source IS NOT NULL AND external_id IS NOT NULL DO NOTHING;
  INSERT INTO pins (kind, point, title, note, created_by, source, external_id, import_type)
  VALUES (
    'view'::pin_kind,
    ST_SetSRID(ST_MakePoint(-74.0559523, 44.3197985), 4326)::geography,
    'Viewpoint',
    NULL,
    owner_id,
    'adk-import',
    '989',
    'viewpoints'
  ) ON CONFLICT (source, external_id) WHERE source IS NOT NULL AND external_id IS NOT NULL DO NOTHING;
  INSERT INTO pins (kind, point, title, note, created_by, source, external_id, import_type)
  VALUES (
    'view'::pin_kind,
    ST_SetSRID(ST_MakePoint(-74.0543585, 44.3205611), 4326)::geography,
    'Viewpoint',
    NULL,
    owner_id,
    'adk-import',
    '990',
    'viewpoints'
  ) ON CONFLICT (source, external_id) WHERE source IS NOT NULL AND external_id IS NOT NULL DO NOTHING;
  INSERT INTO pins (kind, point, title, note, created_by, source, external_id, import_type)
  VALUES (
    'view'::pin_kind,
    ST_SetSRID(ST_MakePoint(-74.2629212, 44.4484281), 4326)::geography,
    'Viewpoint',
    NULL,
    owner_id,
    'adk-import',
    '991',
    'viewpoints'
  ) ON CONFLICT (source, external_id) WHERE source IS NOT NULL AND external_id IS NOT NULL DO NOTHING;
  INSERT INTO pins (kind, point, title, note, created_by, source, external_id, import_type)
  VALUES (
    'view'::pin_kind,
    ST_SetSRID(ST_MakePoint(-74.2645144, 44.4484166), 4326)::geography,
    'Viewpoint',
    NULL,
    owner_id,
    'adk-import',
    '992',
    'viewpoints'
  ) ON CONFLICT (source, external_id) WHERE source IS NOT NULL AND external_id IS NOT NULL DO NOTHING;
  INSERT INTO pins (kind, point, title, note, created_by, source, external_id, import_type)
  VALUES (
    'view'::pin_kind,
    ST_SetSRID(ST_MakePoint(-74.2591768, 44.4455559), 4326)::geography,
    'Viewpoint',
    NULL,
    owner_id,
    'adk-import',
    '993',
    'viewpoints'
  ) ON CONFLICT (source, external_id) WHERE source IS NOT NULL AND external_id IS NOT NULL DO NOTHING;
  INSERT INTO pins (kind, point, title, note, created_by, source, external_id, import_type)
  VALUES (
    'view'::pin_kind,
    ST_SetSRID(ST_MakePoint(-73.8634725, 44.3841273), 4326)::geography,
    'Viewpoint',
    NULL,
    owner_id,
    'adk-import',
    '994',
    'viewpoints'
  ) ON CONFLICT (source, external_id) WHERE source IS NOT NULL AND external_id IS NOT NULL DO NOTHING;
  INSERT INTO pins (kind, point, title, note, created_by, source, external_id, import_type)
  VALUES (
    'view'::pin_kind,
    ST_SetSRID(ST_MakePoint(-73.887253, 44.3781025), 4326)::geography,
    'Viewpoint',
    NULL,
    owner_id,
    'adk-import',
    '995',
    'viewpoints'
  ) ON CONFLICT (source, external_id) WHERE source IS NOT NULL AND external_id IS NOT NULL DO NOTHING;
  INSERT INTO pins (kind, point, title, note, created_by, source, external_id, import_type)
  VALUES (
    'view'::pin_kind,
    ST_SetSRID(ST_MakePoint(-73.9676899, 44.1332845), 4326)::geography,
    'Hitch-up Matilda',
    NULL,
    owner_id,
    'adk-import',
    '996',
    'viewpoints'
  ) ON CONFLICT (source, external_id) WHERE source IS NOT NULL AND external_id IS NOT NULL DO NOTHING;
  INSERT INTO pins (kind, point, title, note, created_by, source, external_id, import_type)
  VALUES (
    'view'::pin_kind,
    ST_SetSRID(ST_MakePoint(-73.9687588, 44.1324672), 4326)::geography,
    'Hitch-up Matilda',
    NULL,
    owner_id,
    'adk-import',
    '997',
    'viewpoints'
  ) ON CONFLICT (source, external_id) WHERE source IS NOT NULL AND external_id IS NOT NULL DO NOTHING;
  INSERT INTO pins (kind, point, title, note, created_by, source, external_id, import_type)
  VALUES (
    'view'::pin_kind,
    ST_SetSRID(ST_MakePoint(-74.0108568, 44.1274266), 4326)::geography,
    'Viewpoint',
    NULL,
    owner_id,
    'adk-import',
    '998',
    'viewpoints'
  ) ON CONFLICT (source, external_id) WHERE source IS NOT NULL AND external_id IS NOT NULL DO NOTHING;
  INSERT INTO pins (kind, point, title, note, created_by, source, external_id, import_type)
  VALUES (
    'view'::pin_kind,
    ST_SetSRID(ST_MakePoint(-74.0112578, 44.1275038), 4326)::geography,
    'Viewpoint',
    NULL,
    owner_id,
    'adk-import',
    '999',
    'viewpoints'
  ) ON CONFLICT (source, external_id) WHERE source IS NOT NULL AND external_id IS NOT NULL DO NOTHING;
  INSERT INTO pins (kind, point, title, note, created_by, source, external_id, import_type)
  VALUES (
    'view'::pin_kind,
    ST_SetSRID(ST_MakePoint(-73.8348209, 44.0938436), 4326)::geography,
    'Viewpoint',
    NULL,
    owner_id,
    'adk-import',
    '1000',
    'viewpoints'
  ) ON CONFLICT (source, external_id) WHERE source IS NOT NULL AND external_id IS NOT NULL DO NOTHING;
  INSERT INTO pins (kind, point, title, note, created_by, source, external_id, import_type)
  VALUES (
    'view'::pin_kind,
    ST_SetSRID(ST_MakePoint(-73.7723998, 44.0604244), 4326)::geography,
    'South Dix Lookout',
    NULL,
    owner_id,
    'adk-import',
    '1001',
    'viewpoints'
  ) ON CONFLICT (source, external_id) WHERE source IS NOT NULL AND external_id IS NOT NULL DO NOTHING;
  INSERT INTO pins (kind, point, title, note, created_by, source, external_id, import_type)
  VALUES (
    'view'::pin_kind,
    ST_SetSRID(ST_MakePoint(-73.7390968, 44.1406303), 4326)::geography,
    'Ridge Lookout',
    NULL,
    owner_id,
    'adk-import',
    '1002',
    'viewpoints'
  ) ON CONFLICT (source, external_id) WHERE source IS NOT NULL AND external_id IS NOT NULL DO NOTHING;
  INSERT INTO pins (kind, point, title, note, created_by, source, external_id, import_type)
  VALUES (
    'view'::pin_kind,
    ST_SetSRID(ST_MakePoint(-73.7166793, 44.1591851), 4326)::geography,
    'Giant East Slide Lookout',
    NULL,
    owner_id,
    'adk-import',
    '1003',
    'viewpoints'
  ) ON CONFLICT (source, external_id) WHERE source IS NOT NULL AND external_id IS NOT NULL DO NOTHING;
  INSERT INTO pins (kind, point, title, note, created_by, source, external_id, import_type)
  VALUES (
    'view'::pin_kind,
    ST_SetSRID(ST_MakePoint(-74.2004307, 44.1594176), 4326)::geography,
    'Viewpoint',
    NULL,
    owner_id,
    'adk-import',
    '1004',
    'viewpoints'
  ) ON CONFLICT (source, external_id) WHERE source IS NOT NULL AND external_id IS NOT NULL DO NOTHING;
  INSERT INTO pins (kind, point, title, note, created_by, source, external_id, import_type)
  VALUES (
    'view'::pin_kind,
    ST_SetSRID(ST_MakePoint(-74.2147599, 44.1470555), 4326)::geography,
    'Viewpoint',
    NULL,
    owner_id,
    'adk-import',
    '1005',
    'viewpoints'
  ) ON CONFLICT (source, external_id) WHERE source IS NOT NULL AND external_id IS NOT NULL DO NOTHING;
  INSERT INTO pins (kind, point, title, note, created_by, source, external_id, import_type)
  VALUES (
    'view'::pin_kind,
    ST_SetSRID(ST_MakePoint(-74.211214, 44.1546501), 4326)::geography,
    'Viewpoint',
    NULL,
    owner_id,
    'adk-import',
    '1006',
    'viewpoints'
  ) ON CONFLICT (source, external_id) WHERE source IS NOT NULL AND external_id IS NOT NULL DO NOTHING;
  INSERT INTO pins (kind, point, title, note, created_by, source, external_id, import_type)
  VALUES (
    'view'::pin_kind,
    ST_SetSRID(ST_MakePoint(-74.0238923, 44.1866897), 4326)::geography,
    'Viewpoint',
    NULL,
    owner_id,
    'adk-import',
    '1007',
    'viewpoints'
  ) ON CONFLICT (source, external_id) WHERE source IS NOT NULL AND external_id IS NOT NULL DO NOTHING;
  INSERT INTO pins (kind, point, title, note, created_by, source, external_id, import_type)
  VALUES (
    'view'::pin_kind,
    ST_SetSRID(ST_MakePoint(-74.0236976, 44.1872607), 4326)::geography,
    'Viewpoint',
    NULL,
    owner_id,
    'adk-import',
    '1008',
    'viewpoints'
  ) ON CONFLICT (source, external_id) WHERE source IS NOT NULL AND external_id IS NOT NULL DO NOTHING;
  INSERT INTO pins (kind, point, title, note, created_by, source, external_id, import_type)
  VALUES (
    'view'::pin_kind,
    ST_SetSRID(ST_MakePoint(-74.0271053, 44.1792781), 4326)::geography,
    'Viewpoint',
    NULL,
    owner_id,
    'adk-import',
    '1009',
    'viewpoints'
  ) ON CONFLICT (source, external_id) WHERE source IS NOT NULL AND external_id IS NOT NULL DO NOTHING;
  INSERT INTO pins (kind, point, title, note, created_by, source, external_id, import_type)
  VALUES (
    'view'::pin_kind,
    ST_SetSRID(ST_MakePoint(-73.9312615, 44.2102202), 4326)::geography,
    'Viewpoint',
    NULL,
    owner_id,
    'adk-import',
    '1010',
    'viewpoints'
  ) ON CONFLICT (source, external_id) WHERE source IS NOT NULL AND external_id IS NOT NULL DO NOTHING;
  INSERT INTO pins (kind, point, title, note, created_by, source, external_id, import_type)
  VALUES (
    'view'::pin_kind,
    ST_SetSRID(ST_MakePoint(-73.7869689, 44.1250007), 4326)::geography,
    'Viewpoint',
    NULL,
    owner_id,
    'adk-import',
    '1011',
    'viewpoints'
  ) ON CONFLICT (source, external_id) WHERE source IS NOT NULL AND external_id IS NOT NULL DO NOTHING;
  INSERT INTO pins (kind, point, title, note, created_by, source, external_id, import_type)
  VALUES (
    'view'::pin_kind,
    ST_SetSRID(ST_MakePoint(-73.8704589, 44.1823266), 4326)::geography,
    'Big Slide Lookout',
    NULL,
    owner_id,
    'adk-import',
    '1012',
    'viewpoints'
  ) ON CONFLICT (source, external_id) WHERE source IS NOT NULL AND external_id IS NOT NULL DO NOTHING;
  INSERT INTO pins (kind, point, title, note, created_by, source, external_id, import_type)
  VALUES (
    'view'::pin_kind,
    ST_SetSRID(ST_MakePoint(-73.8516053, 44.1869985), 4326)::geography,
    'Viewpoint',
    NULL,
    owner_id,
    'adk-import',
    '1013',
    'viewpoints'
  ) ON CONFLICT (source, external_id) WHERE source IS NOT NULL AND external_id IS NOT NULL DO NOTHING;
  INSERT INTO pins (kind, point, title, note, created_by, source, external_id, import_type)
  VALUES (
    'view'::pin_kind,
    ST_SetSRID(ST_MakePoint(-74.1728633, 44.1582244), 4326)::geography,
    'Viewpoint',
    NULL,
    owner_id,
    'adk-import',
    '1014',
    'viewpoints'
  ) ON CONFLICT (source, external_id) WHERE source IS NOT NULL AND external_id IS NOT NULL DO NOTHING;
  INSERT INTO pins (kind, point, title, note, created_by, source, external_id, import_type)
  VALUES (
    'view'::pin_kind,
    ST_SetSRID(ST_MakePoint(-73.6900652, 44.3156454), 4326)::geography,
    'Jay Mountain Lookout',
    NULL,
    owner_id,
    'adk-import',
    '1015',
    'viewpoints'
  ) ON CONFLICT (source, external_id) WHERE source IS NOT NULL AND external_id IS NOT NULL DO NOTHING;
  INSERT INTO pins (kind, point, title, note, created_by, source, external_id, import_type)
  VALUES (
    'view'::pin_kind,
    ST_SetSRID(ST_MakePoint(-73.8112709, 44.1360789), 4326)::geography,
    'Wedge Brook Cascades Lookout',
    NULL,
    owner_id,
    'adk-import',
    '1016',
    'viewpoints'
  ) ON CONFLICT (source, external_id) WHERE source IS NOT NULL AND external_id IS NOT NULL DO NOTHING;
  INSERT INTO pins (kind, point, title, note, created_by, source, external_id, import_type)
  VALUES (
    'view'::pin_kind,
    ST_SetSRID(ST_MakePoint(-73.8079527, 44.1758152), 4326)::geography,
    'Valley View Ledge',
    NULL,
    owner_id,
    'adk-import',
    '1017',
    'viewpoints'
  ) ON CONFLICT (source, external_id) WHERE source IS NOT NULL AND external_id IS NOT NULL DO NOTHING;
  INSERT INTO pins (kind, point, title, note, created_by, source, external_id, import_type)
  VALUES (
    'view'::pin_kind,
    ST_SetSRID(ST_MakePoint(-73.7944186, 44.1677691), 4326)::geography,
    'Snow Mountain Lookout',
    NULL,
    owner_id,
    'adk-import',
    '1018',
    'viewpoints'
  ) ON CONFLICT (source, external_id) WHERE source IS NOT NULL AND external_id IS NOT NULL DO NOTHING;
  INSERT INTO pins (kind, point, title, note, created_by, source, external_id, import_type)
  VALUES (
    'view'::pin_kind,
    ST_SetSRID(ST_MakePoint(-73.8440173, 44.1070796), 4326)::geography,
    'Marble Point',
    NULL,
    owner_id,
    'adk-import',
    '1019',
    'viewpoints'
  ) ON CONFLICT (source, external_id) WHERE source IS NOT NULL AND external_id IS NOT NULL DO NOTHING;
  INSERT INTO pins (kind, point, title, note, created_by, source, external_id, import_type)
  VALUES (
    'view'::pin_kind,
    ST_SetSRID(ST_MakePoint(-73.8327398, 44.1086641), 4326)::geography,
    'Outlook #2',
    NULL,
    owner_id,
    'adk-import',
    '1020',
    'viewpoints'
  ) ON CONFLICT (source, external_id) WHERE source IS NOT NULL AND external_id IS NOT NULL DO NOTHING;
  INSERT INTO pins (kind, point, title, note, created_by, source, external_id, import_type)
  VALUES (
    'view'::pin_kind,
    ST_SetSRID(ST_MakePoint(-73.8323205, 44.1084548), 4326)::geography,
    'Outlook #1',
    NULL,
    owner_id,
    'adk-import',
    '1021',
    'viewpoints'
  ) ON CONFLICT (source, external_id) WHERE source IS NOT NULL AND external_id IS NOT NULL DO NOTHING;
  INSERT INTO pins (kind, point, title, note, created_by, source, external_id, import_type)
  VALUES (
    'view'::pin_kind,
    ST_SetSRID(ST_MakePoint(-73.8372277, 44.1104884), 4326)::geography,
    'Outlook #4',
    NULL,
    owner_id,
    'adk-import',
    '1022',
    'viewpoints'
  ) ON CONFLICT (source, external_id) WHERE source IS NOT NULL AND external_id IS NOT NULL DO NOTHING;
  INSERT INTO pins (kind, point, title, note, created_by, source, external_id, import_type)
  VALUES (
    'view'::pin_kind,
    ST_SetSRID(ST_MakePoint(-73.8441922, 44.1106473), 4326)::geography,
    'Outlook #5',
    NULL,
    owner_id,
    'adk-import',
    '1023',
    'viewpoints'
  ) ON CONFLICT (source, external_id) WHERE source IS NOT NULL AND external_id IS NOT NULL DO NOTHING;
  INSERT INTO pins (kind, point, title, note, created_by, source, external_id, import_type)
  VALUES (
    'view'::pin_kind,
    ST_SetSRID(ST_MakePoint(-73.8355217, 44.1094652), 4326)::geography,
    'Outlook #3',
    NULL,
    owner_id,
    'adk-import',
    '1024',
    'viewpoints'
  ) ON CONFLICT (source, external_id) WHERE source IS NOT NULL AND external_id IS NOT NULL DO NOTHING;
  INSERT INTO pins (kind, point, title, note, created_by, source, external_id, import_type)
  VALUES (
    'view'::pin_kind,
    ST_SetSRID(ST_MakePoint(-73.8296714, 44.1180002), 4326)::geography,
    'Rainbows Falls Lookout',
    NULL,
    owner_id,
    'adk-import',
    '1025',
    'viewpoints'
  ) ON CONFLICT (source, external_id) WHERE source IS NOT NULL AND external_id IS NOT NULL DO NOTHING;
  INSERT INTO pins (kind, point, title, note, created_by, source, external_id, import_type)
  VALUES (
    'view'::pin_kind,
    ST_SetSRID(ST_MakePoint(-73.9397076, 44.0707489), 4326)::geography,
    'Allen Lookout East',
    NULL,
    owner_id,
    'adk-import',
    '1026',
    'viewpoints'
  ) ON CONFLICT (source, external_id) WHERE source IS NOT NULL AND external_id IS NOT NULL DO NOTHING;
  INSERT INTO pins (kind, point, title, note, created_by, source, external_id, import_type)
  VALUES (
    'view'::pin_kind,
    ST_SetSRID(ST_MakePoint(-73.8234978, 44.1152514), 4326)::geography,
    'Gothic Window',
    NULL,
    owner_id,
    'adk-import',
    '1027',
    'viewpoints'
  ) ON CONFLICT (source, external_id) WHERE source IS NOT NULL AND external_id IS NOT NULL DO NOTHING;
  INSERT INTO pins (kind, point, title, note, created_by, source, external_id, import_type)
  VALUES (
    'view'::pin_kind,
    ST_SetSRID(ST_MakePoint(-73.8237241, 44.1120974), 4326)::geography,
    'South Outlook',
    NULL,
    owner_id,
    'adk-import',
    '1028',
    'viewpoints'
  ) ON CONFLICT (source, external_id) WHERE source IS NOT NULL AND external_id IS NOT NULL DO NOTHING;
  INSERT INTO pins (kind, point, title, note, created_by, source, external_id, import_type)
  VALUES (
    'view'::pin_kind,
    ST_SetSRID(ST_MakePoint(-73.8189991, 44.1148924), 4326)::geography,
    'North Outlook',
    NULL,
    owner_id,
    'adk-import',
    '1029',
    'viewpoints'
  ) ON CONFLICT (source, external_id) WHERE source IS NOT NULL AND external_id IS NOT NULL DO NOTHING;
  INSERT INTO pins (kind, point, title, note, created_by, source, external_id, import_type)
  VALUES (
    'view'::pin_kind,
    ST_SetSRID(ST_MakePoint(-73.85625, 44.1235942), 4326)::geography,
    'Pyramid Peak Lookout',
    NULL,
    owner_id,
    'adk-import',
    '1030',
    'viewpoints'
  ) ON CONFLICT (source, external_id) WHERE source IS NOT NULL AND external_id IS NOT NULL DO NOTHING;
  INSERT INTO pins (kind, point, title, note, created_by, source, external_id, import_type)
  VALUES (
    'view'::pin_kind,
    ST_SetSRID(ST_MakePoint(-73.6896345, 44.1737035), 4326)::geography,
    'High Bank',
    NULL,
    owner_id,
    'adk-import',
    '1031',
    'viewpoints'
  ) ON CONFLICT (source, external_id) WHERE source IS NOT NULL AND external_id IS NOT NULL DO NOTHING;
  INSERT INTO pins (kind, point, title, note, created_by, source, external_id, import_type)
  VALUES (
    'view'::pin_kind,
    ST_SetSRID(ST_MakePoint(-73.7611301, 44.1503463), 4326)::geography,
    'Roaring Brook Falls Lower Lookout',
    NULL,
    owner_id,
    'adk-import',
    '1032',
    'viewpoints'
  ) ON CONFLICT (source, external_id) WHERE source IS NOT NULL AND external_id IS NOT NULL DO NOTHING;
  INSERT INTO pins (kind, point, title, note, created_by, source, external_id, import_type)
  VALUES (
    'view'::pin_kind,
    ST_SetSRID(ST_MakePoint(-73.7600438, 44.1506792), 4326)::geography,
    'Roaring Brook Falls Upper Lookout',
    NULL,
    owner_id,
    'adk-import',
    '1033',
    'viewpoints'
  ) ON CONFLICT (source, external_id) WHERE source IS NOT NULL AND external_id IS NOT NULL DO NOTHING;
  INSERT INTO pins (kind, point, title, note, created_by, source, external_id, import_type)
  VALUES (
    'view'::pin_kind,
    ST_SetSRID(ST_MakePoint(-73.8508031, 44.113679), 4326)::geography,
    'Sawteeth Lookout',
    NULL,
    owner_id,
    'adk-import',
    '1034',
    'viewpoints'
  ) ON CONFLICT (source, external_id) WHERE source IS NOT NULL AND external_id IS NOT NULL DO NOTHING;
  INSERT INTO pins (kind, point, title, note, created_by, source, external_id, import_type)
  VALUES (
    'view'::pin_kind,
    ST_SetSRID(ST_MakePoint(-73.6494202, 44.1506735), 4326)::geography,
    'Blueberry Cobbles',
    NULL,
    owner_id,
    'adk-import',
    '1035',
    'viewpoints'
  ) ON CONFLICT (source, external_id) WHERE source IS NOT NULL AND external_id IS NOT NULL DO NOTHING;
  INSERT INTO pins (kind, point, title, note, created_by, source, external_id, import_type)
  VALUES (
    'view'::pin_kind,
    ST_SetSRID(ST_MakePoint(-73.8244149, 44.110022), 4326)::geography,
    'Fish Hawk Cliffs Lookout',
    NULL,
    owner_id,
    'adk-import',
    '1036',
    'viewpoints'
  ) ON CONFLICT (source, external_id) WHERE source IS NOT NULL AND external_id IS NOT NULL DO NOTHING;
  INSERT INTO pins (kind, point, title, note, created_by, source, external_id, import_type)
  VALUES (
    'view'::pin_kind,
    ST_SetSRID(ST_MakePoint(-73.7742475, 44.0598451), 4326)::geography,
    'Viewpoint',
    NULL,
    owner_id,
    'adk-import',
    '1037',
    'viewpoints'
  ) ON CONFLICT (source, external_id) WHERE source IS NOT NULL AND external_id IS NOT NULL DO NOTHING;
  INSERT INTO pins (kind, point, title, note, created_by, source, external_id, import_type)
  VALUES (
    'view'::pin_kind,
    ST_SetSRID(ST_MakePoint(-73.7768331, 44.0631906), 4326)::geography,
    'Viewpoint',
    NULL,
    owner_id,
    'adk-import',
    '1038',
    'viewpoints'
  ) ON CONFLICT (source, external_id) WHERE source IS NOT NULL AND external_id IS NOT NULL DO NOTHING;
  INSERT INTO pins (kind, point, title, note, created_by, source, external_id, import_type)
  VALUES (
    'view'::pin_kind,
    ST_SetSRID(ST_MakePoint(-73.7788649, 44.0680474), 4326)::geography,
    'Viewpoint',
    NULL,
    owner_id,
    'adk-import',
    '1039',
    'viewpoints'
  ) ON CONFLICT (source, external_id) WHERE source IS NOT NULL AND external_id IS NOT NULL DO NOTHING;
  INSERT INTO pins (kind, point, title, note, created_by, source, external_id, import_type)
  VALUES (
    'view'::pin_kind,
    ST_SetSRID(ST_MakePoint(-73.7791546, 44.0759879), 4326)::geography,
    'Viewpoint',
    NULL,
    owner_id,
    'adk-import',
    '1040',
    'viewpoints'
  ) ON CONFLICT (source, external_id) WHERE source IS NOT NULL AND external_id IS NOT NULL DO NOTHING;
  INSERT INTO pins (kind, point, title, note, created_by, source, external_id, import_type)
  VALUES (
    'view'::pin_kind,
    ST_SetSRID(ST_MakePoint(-73.7817784, 44.0785246), 4326)::geography,
    'Viewpoint',
    NULL,
    owner_id,
    'adk-import',
    '1041',
    'viewpoints'
  ) ON CONFLICT (source, external_id) WHERE source IS NOT NULL AND external_id IS NOT NULL DO NOTHING;
  INSERT INTO pins (kind, point, title, note, created_by, source, external_id, import_type)
  VALUES (
    'view'::pin_kind,
    ST_SetSRID(ST_MakePoint(-73.7800913, 44.0779408), 4326)::geography,
    'Viewpoint',
    NULL,
    owner_id,
    'adk-import',
    '1042',
    'viewpoints'
  ) ON CONFLICT (source, external_id) WHERE source IS NOT NULL AND external_id IS NOT NULL DO NOTHING;
  INSERT INTO pins (kind, point, title, note, created_by, source, external_id, import_type)
  VALUES (
    'view'::pin_kind,
    ST_SetSRID(ST_MakePoint(-73.8852657, 44.174115), 4326)::geography,
    'Yard Lookout',
    NULL,
    owner_id,
    'adk-import',
    '1043',
    'viewpoints'
  ) ON CONFLICT (source, external_id) WHERE source IS NOT NULL AND external_id IS NOT NULL DO NOTHING;
  INSERT INTO pins (kind, point, title, note, created_by, source, external_id, import_type)
  VALUES (
    'view'::pin_kind,
    ST_SetSRID(ST_MakePoint(-73.8749928, 44.1810081), 4326)::geography,
    'Big Slide Lookout West',
    NULL,
    owner_id,
    'adk-import',
    '1044',
    'viewpoints'
  ) ON CONFLICT (source, external_id) WHERE source IS NOT NULL AND external_id IS NOT NULL DO NOTHING;
  INSERT INTO pins (kind, point, title, note, created_by, source, external_id, import_type)
  VALUES (
    'view'::pin_kind,
    ST_SetSRID(ST_MakePoint(-73.8525439, 44.0702626), 4326)::geography,
    '72 Steps',
    NULL,
    owner_id,
    'adk-import',
    '1045',
    'viewpoints'
  ) ON CONFLICT (source, external_id) WHERE source IS NOT NULL AND external_id IS NOT NULL DO NOTHING;
  INSERT INTO pins (kind, point, title, note, created_by, source, external_id, import_type)
  VALUES (
    'view'::pin_kind,
    ST_SetSRID(ST_MakePoint(-73.8468093, 44.0775275), 4326)::geography,
    'Lookout Rock',
    NULL,
    owner_id,
    'adk-import',
    '1046',
    'viewpoints'
  ) ON CONFLICT (source, external_id) WHERE source IS NOT NULL AND external_id IS NOT NULL DO NOTHING;
  INSERT INTO pins (kind, point, title, note, created_by, source, external_id, import_type)
  VALUES (
    'view'::pin_kind,
    ST_SetSRID(ST_MakePoint(-73.8285863, 44.1186293), 4326)::geography,
    'Viewpoint',
    NULL,
    owner_id,
    'adk-import',
    '1047',
    'viewpoints'
  ) ON CONFLICT (source, external_id) WHERE source IS NOT NULL AND external_id IS NOT NULL DO NOTHING;
  INSERT INTO pins (kind, point, title, note, created_by, source, external_id, import_type)
  VALUES (
    'view'::pin_kind,
    ST_SetSRID(ST_MakePoint(-73.8229457, 44.1271782), 4326)::geography,
    'Viewpoint',
    NULL,
    owner_id,
    'adk-import',
    '1048',
    'viewpoints'
  ) ON CONFLICT (source, external_id) WHERE source IS NOT NULL AND external_id IS NOT NULL DO NOTHING;
  INSERT INTO pins (kind, point, title, note, created_by, source, external_id, import_type)
  VALUES (
    'view'::pin_kind,
    ST_SetSRID(ST_MakePoint(-73.8242331, 44.1263465), 4326)::geography,
    'Viewpoint',
    NULL,
    owner_id,
    'adk-import',
    '1049',
    'viewpoints'
  ) ON CONFLICT (source, external_id) WHERE source IS NOT NULL AND external_id IS NOT NULL DO NOTHING;
  INSERT INTO pins (kind, point, title, note, created_by, source, external_id, import_type)
  VALUES (
    'view'::pin_kind,
    ST_SetSRID(ST_MakePoint(-73.7341735, 44.4185722), 4326)::geography,
    'Viewpoint',
    NULL,
    owner_id,
    'adk-import',
    '1050',
    'viewpoints'
  ) ON CONFLICT (source, external_id) WHERE source IS NOT NULL AND external_id IS NOT NULL DO NOTHING;
  INSERT INTO pins (kind, point, title, note, created_by, source, external_id, import_type)
  VALUES (
    'view'::pin_kind,
    ST_SetSRID(ST_MakePoint(-73.7374269, 44.4179562), 4326)::geography,
    'Viewpoint',
    NULL,
    owner_id,
    'adk-import',
    '1051',
    'viewpoints'
  ) ON CONFLICT (source, external_id) WHERE source IS NOT NULL AND external_id IS NOT NULL DO NOTHING;
  INSERT INTO pins (kind, point, title, note, created_by, source, external_id, import_type)
  VALUES (
    'view'::pin_kind,
    ST_SetSRID(ST_MakePoint(-73.7357901, 44.4195435), 4326)::geography,
    'Viewpoint',
    NULL,
    owner_id,
    'adk-import',
    '1052',
    'viewpoints'
  ) ON CONFLICT (source, external_id) WHERE source IS NOT NULL AND external_id IS NOT NULL DO NOTHING;
  INSERT INTO pins (kind, point, title, note, created_by, source, external_id, import_type)
  VALUES (
    'view'::pin_kind,
    ST_SetSRID(ST_MakePoint(-73.7607419, 44.2155363), 4326)::geography,
    'Viewpoint',
    NULL,
    owner_id,
    'adk-import',
    '1053',
    'viewpoints'
  ) ON CONFLICT (source, external_id) WHERE source IS NOT NULL AND external_id IS NOT NULL DO NOTHING;
  INSERT INTO pins (kind, point, title, note, created_by, source, external_id, import_type)
  VALUES (
    'view'::pin_kind,
    ST_SetSRID(ST_MakePoint(-73.7621816, 44.1744047), 4326)::geography,
    'Viewpoint',
    NULL,
    owner_id,
    'adk-import',
    '1054',
    'viewpoints'
  ) ON CONFLICT (source, external_id) WHERE source IS NOT NULL AND external_id IS NOT NULL DO NOTHING;
  INSERT INTO pins (kind, point, title, note, created_by, source, external_id, import_type)
  VALUES (
    'view'::pin_kind,
    ST_SetSRID(ST_MakePoint(-73.7568238, 44.1868259), 4326)::geography,
    'Viewpoint',
    NULL,
    owner_id,
    'adk-import',
    '1055',
    'viewpoints'
  ) ON CONFLICT (source, external_id) WHERE source IS NOT NULL AND external_id IS NOT NULL DO NOTHING;
  INSERT INTO pins (kind, point, title, note, created_by, source, external_id, import_type)
  VALUES (
    'view'::pin_kind,
    ST_SetSRID(ST_MakePoint(-73.7595731, 44.1884069), 4326)::geography,
    'Viewpoint',
    NULL,
    owner_id,
    'adk-import',
    '1056',
    'viewpoints'
  ) ON CONFLICT (source, external_id) WHERE source IS NOT NULL AND external_id IS NOT NULL DO NOTHING;
  INSERT INTO pins (kind, point, title, note, created_by, source, external_id, import_type)
  VALUES (
    'view'::pin_kind,
    ST_SetSRID(ST_MakePoint(-73.7446828, 44.1468075), 4326)::geography,
    'Viewpoint',
    NULL,
    owner_id,
    'adk-import',
    '1057',
    'viewpoints'
  ) ON CONFLICT (source, external_id) WHERE source IS NOT NULL AND external_id IS NOT NULL DO NOTHING;
  INSERT INTO pins (kind, point, title, note, created_by, source, external_id, import_type)
  VALUES (
    'view'::pin_kind,
    ST_SetSRID(ST_MakePoint(-73.7434411, 44.1460352), 4326)::geography,
    'Viewpoint',
    NULL,
    owner_id,
    'adk-import',
    '1058',
    'viewpoints'
  ) ON CONFLICT (source, external_id) WHERE source IS NOT NULL AND external_id IS NOT NULL DO NOTHING;
  INSERT INTO pins (kind, point, title, note, created_by, source, external_id, import_type)
  VALUES (
    'view'::pin_kind,
    ST_SetSRID(ST_MakePoint(-73.6428541, 44.1529309), 4326)::geography,
    'Viewpoint',
    NULL,
    owner_id,
    'adk-import',
    '1059',
    'viewpoints'
  ) ON CONFLICT (source, external_id) WHERE source IS NOT NULL AND external_id IS NOT NULL DO NOTHING;
  INSERT INTO pins (kind, point, title, note, created_by, source, external_id, import_type)
  VALUES (
    'view'::pin_kind,
    ST_SetSRID(ST_MakePoint(-74.104076, 44.3342934), 4326)::geography,
    'Viewpoint',
    NULL,
    owner_id,
    'adk-import',
    '1060',
    'viewpoints'
  ) ON CONFLICT (source, external_id) WHERE source IS NOT NULL AND external_id IS NOT NULL DO NOTHING;
  INSERT INTO pins (kind, point, title, note, created_by, source, external_id, import_type)
  VALUES (
    'view'::pin_kind,
    ST_SetSRID(ST_MakePoint(-73.9029995, 44.365763), 4326)::geography,
    'Viewpoint',
    NULL,
    owner_id,
    'adk-import',
    '1061',
    'viewpoints'
  ) ON CONFLICT (source, external_id) WHERE source IS NOT NULL AND external_id IS NOT NULL DO NOTHING;
  INSERT INTO pins (kind, point, title, note, created_by, source, external_id, import_type)
  VALUES (
    'view'::pin_kind,
    ST_SetSRID(ST_MakePoint(-73.9030498, 44.3658387), 4326)::geography,
    'Viewpoint',
    NULL,
    owner_id,
    'adk-import',
    '1062',
    'viewpoints'
  ) ON CONFLICT (source, external_id) WHERE source IS NOT NULL AND external_id IS NOT NULL DO NOTHING;
  INSERT INTO pins (kind, point, title, note, created_by, source, external_id, import_type)
  VALUES (
    'view'::pin_kind,
    ST_SetSRID(ST_MakePoint(-73.6407075, 44.2336719), 4326)::geography,
    'Viewpoint',
    NULL,
    owner_id,
    'adk-import',
    '1063',
    'viewpoints'
  ) ON CONFLICT (source, external_id) WHERE source IS NOT NULL AND external_id IS NOT NULL DO NOTHING;
  INSERT INTO pins (kind, point, title, note, created_by, source, external_id, import_type)
  VALUES (
    'view'::pin_kind,
    ST_SetSRID(ST_MakePoint(-74.0373487, 44.3328938), 4326)::geography,
    'Viewpoint',
    NULL,
    owner_id,
    'adk-import',
    '1064',
    'viewpoints'
  ) ON CONFLICT (source, external_id) WHERE source IS NOT NULL AND external_id IS NOT NULL DO NOTHING;
  INSERT INTO pins (kind, point, title, note, created_by, source, external_id, import_type)
  VALUES (
    'view'::pin_kind,
    ST_SetSRID(ST_MakePoint(-73.8587998, 44.4044839), 4326)::geography,
    'Viewpoint',
    NULL,
    owner_id,
    'adk-import',
    '1065',
    'viewpoints'
  ) ON CONFLICT (source, external_id) WHERE source IS NOT NULL AND external_id IS NOT NULL DO NOTHING;
  INSERT INTO pins (kind, point, title, note, created_by, source, external_id, import_type)
  VALUES (
    'view'::pin_kind,
    ST_SetSRID(ST_MakePoint(-73.6240072, 44.1360593), 4326)::geography,
    'Viewpoint',
    NULL,
    owner_id,
    'adk-import',
    '1066',
    'viewpoints'
  ) ON CONFLICT (source, external_id) WHERE source IS NOT NULL AND external_id IS NOT NULL DO NOTHING;
  INSERT INTO pins (kind, point, title, note, created_by, source, external_id, import_type)
  VALUES (
    'view'::pin_kind,
    ST_SetSRID(ST_MakePoint(-73.627878, 44.1347291), 4326)::geography,
    'Viewpoint',
    NULL,
    owner_id,
    'adk-import',
    '1067',
    'viewpoints'
  ) ON CONFLICT (source, external_id) WHERE source IS NOT NULL AND external_id IS NOT NULL DO NOTHING;
  INSERT INTO pins (kind, point, title, note, created_by, source, external_id, import_type)
  VALUES (
    'view'::pin_kind,
    ST_SetSRID(ST_MakePoint(-73.6361892, 44.1354546), 4326)::geography,
    'Viewpoint',
    NULL,
    owner_id,
    'adk-import',
    '1068',
    'viewpoints'
  ) ON CONFLICT (source, external_id) WHERE source IS NOT NULL AND external_id IS NOT NULL DO NOTHING;
  INSERT INTO pins (kind, point, title, note, created_by, source, external_id, import_type)
  VALUES (
    'view'::pin_kind,
    ST_SetSRID(ST_MakePoint(-73.9752217, 44.1750209), 4326)::geography,
    'Southwest Corner Lookout',
    '853 ft',
    owner_id,
    'adk-import',
    '1069',
    'viewpoints'
  ) ON CONFLICT (source, external_id) WHERE source IS NOT NULL AND external_id IS NOT NULL DO NOTHING;
  INSERT INTO pins (kind, point, title, note, created_by, source, external_id, import_type)
  VALUES (
    'view'::pin_kind,
    ST_SetSRID(ST_MakePoint(-73.6443052, 44.1543195), 4326)::geography,
    'Viewpoint',
    NULL,
    owner_id,
    'adk-import',
    '1070',
    'viewpoints'
  ) ON CONFLICT (source, external_id) WHERE source IS NOT NULL AND external_id IS NOT NULL DO NOTHING;
  INSERT INTO pins (kind, point, title, note, created_by, source, external_id, import_type)
  VALUES (
    'view'::pin_kind,
    ST_SetSRID(ST_MakePoint(-73.8745549, 44.3484749), 4326)::geography,
    'Viewpoint',
    NULL,
    owner_id,
    'adk-import',
    '1071',
    'viewpoints'
  ) ON CONFLICT (source, external_id) WHERE source IS NOT NULL AND external_id IS NOT NULL DO NOTHING;
  INSERT INTO pins (kind, point, title, note, created_by, source, external_id, import_type)
  VALUES (
    'view'::pin_kind,
    ST_SetSRID(ST_MakePoint(-73.8744141, 44.348706), 4326)::geography,
    'Viewpoint',
    NULL,
    owner_id,
    'adk-import',
    '1072',
    'viewpoints'
  ) ON CONFLICT (source, external_id) WHERE source IS NOT NULL AND external_id IS NOT NULL DO NOTHING;
  INSERT INTO pins (kind, point, title, note, created_by, source, external_id, import_type)
  VALUES (
    'view'::pin_kind,
    ST_SetSRID(ST_MakePoint(-73.8737918, 44.3490282), 4326)::geography,
    'Viewpoint',
    NULL,
    owner_id,
    'adk-import',
    '1073',
    'viewpoints'
  ) ON CONFLICT (source, external_id) WHERE source IS NOT NULL AND external_id IS NOT NULL DO NOTHING;
  INSERT INTO pins (kind, point, title, note, created_by, source, external_id, import_type)
  VALUES (
    'view'::pin_kind,
    ST_SetSRID(ST_MakePoint(-73.8741352, 44.3487098), 4326)::geography,
    'Viewpoint',
    NULL,
    owner_id,
    'adk-import',
    '1074',
    'viewpoints'
  ) ON CONFLICT (source, external_id) WHERE source IS NOT NULL AND external_id IS NOT NULL DO NOTHING;
  INSERT INTO pins (kind, point, title, note, created_by, source, external_id, import_type)
  VALUES (
    'view'::pin_kind,
    ST_SetSRID(ST_MakePoint(-73.8736416, 44.3490839), 4326)::geography,
    'Viewpoint',
    NULL,
    owner_id,
    'adk-import',
    '1075',
    'viewpoints'
  ) ON CONFLICT (source, external_id) WHERE source IS NOT NULL AND external_id IS NOT NULL DO NOTHING;
  INSERT INTO pins (kind, point, title, note, created_by, source, external_id, import_type)
  VALUES (
    'view'::pin_kind,
    ST_SetSRID(ST_MakePoint(-73.8648746, 44.215483), 4326)::geography,
    'Viewpoint',
    NULL,
    owner_id,
    'adk-import',
    '1076',
    'viewpoints'
  ) ON CONFLICT (source, external_id) WHERE source IS NOT NULL AND external_id IS NOT NULL DO NOTHING;
  INSERT INTO pins (kind, point, title, note, created_by, source, external_id, import_type)
  VALUES (
    'view'::pin_kind,
    ST_SetSRID(ST_MakePoint(-73.8925283, 44.3561627), 4326)::geography,
    'Viewpoint',
    NULL,
    owner_id,
    'adk-import',
    '1077',
    'viewpoints'
  ) ON CONFLICT (source, external_id) WHERE source IS NOT NULL AND external_id IS NOT NULL DO NOTHING;
  INSERT INTO pins (kind, point, title, note, created_by, source, external_id, import_type)
  VALUES (
    'view'::pin_kind,
    ST_SetSRID(ST_MakePoint(-73.6134578, 44.0400338), 4326)::geography,
    'west view',
    NULL,
    owner_id,
    'adk-import',
    '1078',
    'viewpoints'
  ) ON CONFLICT (source, external_id) WHERE source IS NOT NULL AND external_id IS NOT NULL DO NOTHING;
  INSERT INTO pins (kind, point, title, note, created_by, source, external_id, import_type)
  VALUES (
    'view'::pin_kind,
    ST_SetSRID(ST_MakePoint(-73.5977793, 44.0380581), 4326)::geography,
    'south view',
    NULL,
    owner_id,
    'adk-import',
    '1079',
    'viewpoints'
  ) ON CONFLICT (source, external_id) WHERE source IS NOT NULL AND external_id IS NOT NULL DO NOTHING;
  INSERT INTO pins (kind, point, title, note, created_by, source, external_id, import_type)
  VALUES (
    'view'::pin_kind,
    ST_SetSRID(ST_MakePoint(-73.741256, 44.1457748), 4326)::geography,
    'Giant Washbowl Overlook',
    NULL,
    owner_id,
    'adk-import',
    '1080',
    'viewpoints'
  ) ON CONFLICT (source, external_id) WHERE source IS NOT NULL AND external_id IS NOT NULL DO NOTHING;
  INSERT INTO pins (kind, point, title, note, created_by, source, external_id, import_type)
  VALUES (
    'view'::pin_kind,
    ST_SetSRID(ST_MakePoint(-73.967088, 44.254843), 4326)::geography,
    'Lake Placid Olympic Jumping Complex K-120 Meter Jump Observation Deck',
    NULL,
    owner_id,
    'adk-import',
    '1081',
    'viewpoints'
  ) ON CONFLICT (source, external_id) WHERE source IS NOT NULL AND external_id IS NOT NULL DO NOTHING;
  INSERT INTO pins (kind, point, title, note, created_by, source, external_id, import_type)
  VALUES (
    'view'::pin_kind,
    ST_SetSRID(ST_MakePoint(-74.2524689, 44.4314337), 4326)::geography,
    'Viewpoint',
    NULL,
    owner_id,
    'adk-import',
    '1082',
    'viewpoints'
  ) ON CONFLICT (source, external_id) WHERE source IS NOT NULL AND external_id IS NOT NULL DO NOTHING;
  INSERT INTO pins (kind, point, title, note, created_by, source, external_id, import_type)
  VALUES (
    'view'::pin_kind,
    ST_SetSRID(ST_MakePoint(-74.2510581, 44.4315831), 4326)::geography,
    'Viewpoint',
    NULL,
    owner_id,
    'adk-import',
    '1083',
    'viewpoints'
  ) ON CONFLICT (source, external_id) WHERE source IS NOT NULL AND external_id IS NOT NULL DO NOTHING;
  INSERT INTO pins (kind, point, title, note, created_by, source, external_id, import_type)
  VALUES (
    'view'::pin_kind,
    ST_SetSRID(ST_MakePoint(-74.2611179, 44.4350673), 4326)::geography,
    'Viewpoint',
    NULL,
    owner_id,
    'adk-import',
    '1084',
    'viewpoints'
  ) ON CONFLICT (source, external_id) WHERE source IS NOT NULL AND external_id IS NOT NULL DO NOTHING;
  INSERT INTO pins (kind, point, title, note, created_by, source, external_id, import_type)
  VALUES (
    'view'::pin_kind,
    ST_SetSRID(ST_MakePoint(-73.7202539, 44.161092), 4326)::geography,
    'Giant Mountain',
    NULL,
    owner_id,
    'adk-import',
    '1085',
    'viewpoints'
  ) ON CONFLICT (source, external_id) WHERE source IS NOT NULL AND external_id IS NOT NULL DO NOTHING;
  INSERT INTO pins (kind, point, title, note, created_by, source, external_id, import_type)
  VALUES (
    'view'::pin_kind,
    ST_SetSRID(ST_MakePoint(-73.5966292, 44.1925791), 4326)::geography,
    'California Overlook',
    NULL,
    owner_id,
    'adk-import',
    '1086',
    'viewpoints'
  ) ON CONFLICT (source, external_id) WHERE source IS NOT NULL AND external_id IS NOT NULL DO NOTHING;
  INSERT INTO pins (kind, point, title, note, created_by, source, external_id, import_type)
  VALUES (
    'view'::pin_kind,
    ST_SetSRID(ST_MakePoint(-73.6254078, 44.2219934), 4326)::geography,
    'Giant View',
    NULL,
    owner_id,
    'adk-import',
    '1087',
    'viewpoints'
  ) ON CONFLICT (source, external_id) WHERE source IS NOT NULL AND external_id IS NOT NULL DO NOTHING;
  INSERT INTO pins (kind, point, title, note, created_by, source, external_id, import_type)
  VALUES (
    'view'::pin_kind,
    ST_SetSRID(ST_MakePoint(-73.622882, 44.2204867), 4326)::geography,
    'Viewpoint',
    NULL,
    owner_id,
    'adk-import',
    '1088',
    'viewpoints'
  ) ON CONFLICT (source, external_id) WHERE source IS NOT NULL AND external_id IS NOT NULL DO NOTHING;
  INSERT INTO pins (kind, point, title, note, created_by, source, external_id, import_type)
  VALUES (
    'view'::pin_kind,
    ST_SetSRID(ST_MakePoint(-73.6187884, 44.2272179), 4326)::geography,
    'Viewpoint',
    NULL,
    owner_id,
    'adk-import',
    '1089',
    'viewpoints'
  ) ON CONFLICT (source, external_id) WHERE source IS NOT NULL AND external_id IS NOT NULL DO NOTHING;
  INSERT INTO pins (kind, point, title, note, created_by, source, external_id, import_type)
  VALUES (
    'view'::pin_kind,
    ST_SetSRID(ST_MakePoint(-73.643904, 44.2369414), 4326)::geography,
    'Viewpoint',
    NULL,
    owner_id,
    'adk-import',
    '1090',
    'viewpoints'
  ) ON CONFLICT (source, external_id) WHERE source IS NOT NULL AND external_id IS NOT NULL DO NOTHING;
  INSERT INTO pins (kind, point, title, note, created_by, source, external_id, import_type)
  VALUES (
    'view'::pin_kind,
    ST_SetSRID(ST_MakePoint(-73.7679056, 44.2167876), 4326)::geography,
    'Viewpoint',
    NULL,
    owner_id,
    'adk-import',
    '1091',
    'viewpoints'
  ) ON CONFLICT (source, external_id) WHERE source IS NOT NULL AND external_id IS NOT NULL DO NOTHING;
  INSERT INTO pins (kind, point, title, note, created_by, source, external_id, import_type)
  VALUES (
    'view'::pin_kind,
    ST_SetSRID(ST_MakePoint(-73.9308833, 44.2098742), 4326)::geography,
    'Viewpoint',
    NULL,
    owner_id,
    'adk-import',
    '1092',
    'viewpoints'
  ) ON CONFLICT (source, external_id) WHERE source IS NOT NULL AND external_id IS NOT NULL DO NOTHING;
  INSERT INTO pins (kind, point, title, note, created_by, source, external_id, import_type)
  VALUES (
    'view'::pin_kind,
    ST_SetSRID(ST_MakePoint(-73.9304038, 44.2095546), 4326)::geography,
    'Viewpoint',
    NULL,
    owner_id,
    'adk-import',
    '1093',
    'viewpoints'
  ) ON CONFLICT (source, external_id) WHERE source IS NOT NULL AND external_id IS NOT NULL DO NOTHING;
  INSERT INTO pins (kind, point, title, note, created_by, source, external_id, import_type)
  VALUES (
    'view'::pin_kind,
    ST_SetSRID(ST_MakePoint(-73.6923661, 44.1246258), 4326)::geography,
    'Viewpoint',
    NULL,
    owner_id,
    'adk-import',
    '1094',
    'viewpoints'
  ) ON CONFLICT (source, external_id) WHERE source IS NOT NULL AND external_id IS NOT NULL DO NOTHING;
  INSERT INTO pins (kind, point, title, note, created_by, source, external_id, import_type)
  VALUES (
    'view'::pin_kind,
    ST_SetSRID(ST_MakePoint(-73.6918805, 44.1252829), 4326)::geography,
    'Viewpoint',
    NULL,
    owner_id,
    'adk-import',
    '1095',
    'viewpoints'
  ) ON CONFLICT (source, external_id) WHERE source IS NOT NULL AND external_id IS NOT NULL DO NOTHING;
  INSERT INTO pins (kind, point, title, note, created_by, source, external_id, import_type)
  VALUES (
    'view'::pin_kind,
    ST_SetSRID(ST_MakePoint(-74.5449846, 44.1284203), 4326)::geography,
    'Viewpoint',
    NULL,
    owner_id,
    'adk-import',
    '1096',
    'viewpoints'
  ) ON CONFLICT (source, external_id) WHERE source IS NOT NULL AND external_id IS NOT NULL DO NOTHING;
  INSERT INTO pins (kind, point, title, note, created_by, source, external_id, import_type)
  VALUES (
    'view'::pin_kind,
    ST_SetSRID(ST_MakePoint(-74.5452697, 44.1289054), 4326)::geography,
    'Viewpoint',
    NULL,
    owner_id,
    'adk-import',
    '1097',
    'viewpoints'
  ) ON CONFLICT (source, external_id) WHERE source IS NOT NULL AND external_id IS NOT NULL DO NOTHING;
  INSERT INTO pins (kind, point, title, note, created_by, source, external_id, import_type)
  VALUES (
    'view'::pin_kind,
    ST_SetSRID(ST_MakePoint(-73.7816275, 44.3067956), 4326)::geography,
    'Viewpoint',
    NULL,
    owner_id,
    'adk-import',
    '1098',
    'viewpoints'
  ) ON CONFLICT (source, external_id) WHERE source IS NOT NULL AND external_id IS NOT NULL DO NOTHING;
  INSERT INTO pins (kind, point, title, note, created_by, source, external_id, import_type)
  VALUES (
    'view'::pin_kind,
    ST_SetSRID(ST_MakePoint(-74.4500524, 44.3269006), 4326)::geography,
    'Viewpoint',
    NULL,
    owner_id,
    'adk-import',
    '1099',
    'viewpoints'
  ) ON CONFLICT (source, external_id) WHERE source IS NOT NULL AND external_id IS NOT NULL DO NOTHING;
  INSERT INTO pins (kind, point, title, note, created_by, source, external_id, import_type)
  VALUES (
    'view'::pin_kind,
    ST_SetSRID(ST_MakePoint(-74.4497917, 44.3279974), 4326)::geography,
    'Viewpoint',
    NULL,
    owner_id,
    'adk-import',
    '1100',
    'viewpoints'
  ) ON CONFLICT (source, external_id) WHERE source IS NOT NULL AND external_id IS NOT NULL DO NOTHING;
  INSERT INTO pins (kind, point, title, note, created_by, source, external_id, import_type)
  VALUES (
    'view'::pin_kind,
    ST_SetSRID(ST_MakePoint(-73.8133037, 44.3123645), 4326)::geography,
    'Viewpoint',
    NULL,
    owner_id,
    'adk-import',
    '1101',
    'viewpoints'
  ) ON CONFLICT (source, external_id) WHERE source IS NOT NULL AND external_id IS NOT NULL DO NOTHING;
  INSERT INTO pins (kind, point, title, note, created_by, source, external_id, import_type)
  VALUES (
    'view'::pin_kind,
    ST_SetSRID(ST_MakePoint(-73.8134401, 44.3126953), 4326)::geography,
    'Viewpoint',
    NULL,
    owner_id,
    'adk-import',
    '1102',
    'viewpoints'
  ) ON CONFLICT (source, external_id) WHERE source IS NOT NULL AND external_id IS NOT NULL DO NOTHING;
  INSERT INTO pins (kind, point, title, note, created_by, source, external_id, import_type)
  VALUES (
    'view'::pin_kind,
    ST_SetSRID(ST_MakePoint(-73.8123898, 44.3121496), 4326)::geography,
    'Viewpoint',
    NULL,
    owner_id,
    'adk-import',
    '1103',
    'viewpoints'
  ) ON CONFLICT (source, external_id) WHERE source IS NOT NULL AND external_id IS NOT NULL DO NOTHING;
  INSERT INTO pins (kind, point, title, note, created_by, source, external_id, import_type)
  VALUES (
    'view'::pin_kind,
    ST_SetSRID(ST_MakePoint(-73.5672387, 44.0730725), 4326)::geography,
    'Viewpoint',
    NULL,
    owner_id,
    'adk-import',
    '1104',
    'viewpoints'
  ) ON CONFLICT (source, external_id) WHERE source IS NOT NULL AND external_id IS NOT NULL DO NOTHING;
  INSERT INTO pins (kind, point, title, note, created_by, source, external_id, import_type)
  VALUES (
    'view'::pin_kind,
    ST_SetSRID(ST_MakePoint(-73.5838731, 44.0493144), 4326)::geography,
    'Viewpoint',
    NULL,
    owner_id,
    'adk-import',
    '1105',
    'viewpoints'
  ) ON CONFLICT (source, external_id) WHERE source IS NOT NULL AND external_id IS NOT NULL DO NOTHING;
  INSERT INTO pins (kind, point, title, note, created_by, source, external_id, import_type)
  VALUES (
    'view'::pin_kind,
    ST_SetSRID(ST_MakePoint(-73.7336464, 44.411413), 4326)::geography,
    'Viewpoint',
    NULL,
    owner_id,
    'adk-import',
    '1106',
    'viewpoints'
  ) ON CONFLICT (source, external_id) WHERE source IS NOT NULL AND external_id IS NOT NULL DO NOTHING;
  INSERT INTO pins (kind, point, title, note, created_by, source, external_id, import_type)
  VALUES (
    'view'::pin_kind,
    ST_SetSRID(ST_MakePoint(-73.7734588, 44.3066244), 4326)::geography,
    'Viewpoint',
    NULL,
    owner_id,
    'adk-import',
    '1107',
    'viewpoints'
  ) ON CONFLICT (source, external_id) WHERE source IS NOT NULL AND external_id IS NOT NULL DO NOTHING;
  INSERT INTO pins (kind, point, title, note, created_by, source, external_id, import_type)
  VALUES (
    'view'::pin_kind,
    ST_SetSRID(ST_MakePoint(-73.7697732, 44.2726022), 4326)::geography,
    'Viewpoint',
    NULL,
    owner_id,
    'adk-import',
    '1108',
    'viewpoints'
  ) ON CONFLICT (source, external_id) WHERE source IS NOT NULL AND external_id IS NOT NULL DO NOTHING;
  INSERT INTO pins (kind, point, title, note, created_by, source, external_id, import_type)
  VALUES (
    'view'::pin_kind,
    ST_SetSRID(ST_MakePoint(-73.7711894, 44.2730324), 4326)::geography,
    'Viewpoint',
    NULL,
    owner_id,
    'adk-import',
    '1109',
    'viewpoints'
  ) ON CONFLICT (source, external_id) WHERE source IS NOT NULL AND external_id IS NOT NULL DO NOTHING;
  INSERT INTO pins (kind, point, title, note, created_by, source, external_id, import_type)
  VALUES (
    'view'::pin_kind,
    ST_SetSRID(ST_MakePoint(-74.3583187, 44.0224982), 4326)::geography,
    'Viewpoint',
    NULL,
    owner_id,
    'adk-import',
    '1110',
    'viewpoints'
  ) ON CONFLICT (source, external_id) WHERE source IS NOT NULL AND external_id IS NOT NULL DO NOTHING;
  INSERT INTO pins (kind, point, title, note, created_by, source, external_id, import_type)
  VALUES (
    'view'::pin_kind,
    ST_SetSRID(ST_MakePoint(-74.3556043, 44.0205745), 4326)::geography,
    'Viewpoint',
    NULL,
    owner_id,
    'adk-import',
    '1111',
    'viewpoints'
  ) ON CONFLICT (source, external_id) WHERE source IS NOT NULL AND external_id IS NOT NULL DO NOTHING;
  INSERT INTO pins (kind, point, title, note, created_by, source, external_id, import_type)
  VALUES (
    'view'::pin_kind,
    ST_SetSRID(ST_MakePoint(-73.5702784, 44.0227926), 4326)::geography,
    'Viewpoint',
    NULL,
    owner_id,
    'adk-import',
    '1112',
    'viewpoints'
  ) ON CONFLICT (source, external_id) WHERE source IS NOT NULL AND external_id IS NOT NULL DO NOTHING;
  INSERT INTO pins (kind, point, title, note, created_by, source, external_id, import_type)
  VALUES (
    'view'::pin_kind,
    ST_SetSRID(ST_MakePoint(-73.7288536, 44.1210716), 4326)::geography,
    'Viewpoint',
    NULL,
    owner_id,
    'adk-import',
    '1113',
    'viewpoints'
  ) ON CONFLICT (source, external_id) WHERE source IS NOT NULL AND external_id IS NOT NULL DO NOTHING;
  INSERT INTO pins (kind, point, title, note, created_by, source, external_id, import_type)
  VALUES (
    'view'::pin_kind,
    ST_SetSRID(ST_MakePoint(-73.7264318, 44.1237819), 4326)::geography,
    'Viewpoint',
    NULL,
    owner_id,
    'adk-import',
    '1114',
    'viewpoints'
  ) ON CONFLICT (source, external_id) WHERE source IS NOT NULL AND external_id IS NOT NULL DO NOTHING;
  INSERT INTO pins (kind, point, title, note, created_by, source, external_id, import_type)
  VALUES (
    'view'::pin_kind,
    ST_SetSRID(ST_MakePoint(-73.7539471, 44.1431221), 4326)::geography,
    'Viewpoint',
    NULL,
    owner_id,
    'adk-import',
    '1115',
    'viewpoints'
  ) ON CONFLICT (source, external_id) WHERE source IS NOT NULL AND external_id IS NOT NULL DO NOTHING;
  INSERT INTO pins (kind, point, title, note, created_by, source, external_id, import_type)
  VALUES (
    'view'::pin_kind,
    ST_SetSRID(ST_MakePoint(-74.4313353, 44.033521), 4326)::geography,
    'Viewpoint',
    NULL,
    owner_id,
    'adk-import',
    '1116',
    'viewpoints'
  ) ON CONFLICT (source, external_id) WHERE source IS NOT NULL AND external_id IS NOT NULL DO NOTHING;
  INSERT INTO pins (kind, point, title, note, created_by, source, external_id, import_type)
  VALUES (
    'view'::pin_kind,
    ST_SetSRID(ST_MakePoint(-73.9129418, 44.3699871), 4326)::geography,
    'Viewpoint',
    NULL,
    owner_id,
    'adk-import',
    '1117',
    'viewpoints'
  ) ON CONFLICT (source, external_id) WHERE source IS NOT NULL AND external_id IS NOT NULL DO NOTHING;
  INSERT INTO pins (kind, point, title, note, created_by, source, external_id, import_type)
  VALUES (
    'view'::pin_kind,
    ST_SetSRID(ST_MakePoint(-73.9039826, 44.3821461), 4326)::geography,
    'Viewpoint',
    NULL,
    owner_id,
    'adk-import',
    '1118',
    'viewpoints'
  ) ON CONFLICT (source, external_id) WHERE source IS NOT NULL AND external_id IS NOT NULL DO NOTHING;
  INSERT INTO pins (kind, point, title, note, created_by, source, external_id, import_type)
  VALUES (
    'view'::pin_kind,
    ST_SetSRID(ST_MakePoint(-73.7774306, 44.3563551), 4326)::geography,
    'Viewpoint',
    NULL,
    owner_id,
    'adk-import',
    '1119',
    'viewpoints'
  ) ON CONFLICT (source, external_id) WHERE source IS NOT NULL AND external_id IS NOT NULL DO NOTHING;
  INSERT INTO pins (kind, point, title, note, created_by, source, external_id, import_type)
  VALUES (
    'view'::pin_kind,
    ST_SetSRID(ST_MakePoint(-73.7786884, 44.3576289), 4326)::geography,
    'Viewpoint',
    NULL,
    owner_id,
    'adk-import',
    '1120',
    'viewpoints'
  ) ON CONFLICT (source, external_id) WHERE source IS NOT NULL AND external_id IS NOT NULL DO NOTHING;
  INSERT INTO pins (kind, point, title, note, created_by, source, external_id, import_type)
  VALUES (
    'view'::pin_kind,
    ST_SetSRID(ST_MakePoint(-73.7081994, 44.2642764), 4326)::geography,
    'Viewpoint',
    NULL,
    owner_id,
    'adk-import',
    '1121',
    'viewpoints'
  ) ON CONFLICT (source, external_id) WHERE source IS NOT NULL AND external_id IS NOT NULL DO NOTHING;
  INSERT INTO pins (kind, point, title, note, created_by, source, external_id, import_type)
  VALUES (
    'view'::pin_kind,
    ST_SetSRID(ST_MakePoint(-73.7309795, 44.2759785), 4326)::geography,
    'Viewpoint',
    NULL,
    owner_id,
    'adk-import',
    '1122',
    'viewpoints'
  ) ON CONFLICT (source, external_id) WHERE source IS NOT NULL AND external_id IS NOT NULL DO NOTHING;
  INSERT INTO pins (kind, point, title, note, created_by, source, external_id, import_type)
  VALUES (
    'view'::pin_kind,
    ST_SetSRID(ST_MakePoint(-73.7163806, 44.2719373), 4326)::geography,
    'Viewpoint',
    NULL,
    owner_id,
    'adk-import',
    '1123',
    'viewpoints'
  ) ON CONFLICT (source, external_id) WHERE source IS NOT NULL AND external_id IS NOT NULL DO NOTHING;
  INSERT INTO pins (kind, point, title, note, created_by, source, external_id, import_type)
  VALUES (
    'view'::pin_kind,
    ST_SetSRID(ST_MakePoint(-73.7396772, 44.2662085), 4326)::geography,
    'Viewpoint',
    NULL,
    owner_id,
    'adk-import',
    '1124',
    'viewpoints'
  ) ON CONFLICT (source, external_id) WHERE source IS NOT NULL AND external_id IS NOT NULL DO NOTHING;
  INSERT INTO pins (kind, point, title, note, created_by, source, external_id, import_type)
  VALUES (
    'view'::pin_kind,
    ST_SetSRID(ST_MakePoint(-73.7303785, 44.2762596), 4326)::geography,
    'Viewpoint',
    NULL,
    owner_id,
    'adk-import',
    '1125',
    'viewpoints'
  ) ON CONFLICT (source, external_id) WHERE source IS NOT NULL AND external_id IS NOT NULL DO NOTHING;
  INSERT INTO pins (kind, point, title, note, created_by, source, external_id, import_type)
  VALUES (
    'view'::pin_kind,
    ST_SetSRID(ST_MakePoint(-73.7196671, 44.273076), 4326)::geography,
    'Viewpoint',
    NULL,
    owner_id,
    'adk-import',
    '1126',
    'viewpoints'
  ) ON CONFLICT (source, external_id) WHERE source IS NOT NULL AND external_id IS NOT NULL DO NOTHING;
  INSERT INTO pins (kind, point, title, note, created_by, source, external_id, import_type)
  VALUES (
    'view'::pin_kind,
    ST_SetSRID(ST_MakePoint(-73.7389009, 44.269241), 4326)::geography,
    'Viewpoint',
    NULL,
    owner_id,
    'adk-import',
    '1127',
    'viewpoints'
  ) ON CONFLICT (source, external_id) WHERE source IS NOT NULL AND external_id IS NOT NULL DO NOTHING;
  INSERT INTO pins (kind, point, title, note, created_by, source, external_id, import_type)
  VALUES (
    'view'::pin_kind,
    ST_SetSRID(ST_MakePoint(-73.8413099, 44.3658923), 4326)::geography,
    'Viewpoint',
    NULL,
    owner_id,
    'adk-import',
    '1128',
    'viewpoints'
  ) ON CONFLICT (source, external_id) WHERE source IS NOT NULL AND external_id IS NOT NULL DO NOTHING;
  INSERT INTO pins (kind, point, title, note, created_by, source, external_id, import_type)
  VALUES (
    'view'::pin_kind,
    ST_SetSRID(ST_MakePoint(-73.8695559, 44.3662096), 4326)::geography,
    'Viewpoint',
    NULL,
    owner_id,
    'adk-import',
    '1129',
    'viewpoints'
  ) ON CONFLICT (source, external_id) WHERE source IS NOT NULL AND external_id IS NOT NULL DO NOTHING;
  INSERT INTO pins (kind, point, title, note, created_by, source, external_id, import_type)
  VALUES (
    'view'::pin_kind,
    ST_SetSRID(ST_MakePoint(-73.8683004, 44.3654702), 4326)::geography,
    'Viewpoint',
    NULL,
    owner_id,
    'adk-import',
    '1130',
    'viewpoints'
  ) ON CONFLICT (source, external_id) WHERE source IS NOT NULL AND external_id IS NOT NULL DO NOTHING;
  INSERT INTO pins (kind, point, title, note, created_by, source, external_id, import_type)
  VALUES (
    'view'::pin_kind,
    ST_SetSRID(ST_MakePoint(-73.8728362, 44.3678416), 4326)::geography,
    'Viewpoint',
    NULL,
    owner_id,
    'adk-import',
    '1131',
    'viewpoints'
  ) ON CONFLICT (source, external_id) WHERE source IS NOT NULL AND external_id IS NOT NULL DO NOTHING;
  INSERT INTO pins (kind, point, title, note, created_by, source, external_id, import_type)
  VALUES (
    'view'::pin_kind,
    ST_SetSRID(ST_MakePoint(-73.8719071, 44.3675471), 4326)::geography,
    'Viewpoint',
    NULL,
    owner_id,
    'adk-import',
    '1132',
    'viewpoints'
  ) ON CONFLICT (source, external_id) WHERE source IS NOT NULL AND external_id IS NOT NULL DO NOTHING;
  INSERT INTO pins (kind, point, title, note, created_by, source, external_id, import_type)
  VALUES (
    'view'::pin_kind,
    ST_SetSRID(ST_MakePoint(-73.7165977, 44.2340052), 4326)::geography,
    'Viewpoint',
    NULL,
    owner_id,
    'adk-import',
    '1133',
    'viewpoints'
  ) ON CONFLICT (source, external_id) WHERE source IS NOT NULL AND external_id IS NOT NULL DO NOTHING;
  INSERT INTO pins (kind, point, title, note, created_by, source, external_id, import_type)
  VALUES (
    'view'::pin_kind,
    ST_SetSRID(ST_MakePoint(-74.4663138, 44.2257572), 4326)::geography,
    'Viewpoint',
    NULL,
    owner_id,
    'adk-import',
    '1134',
    'viewpoints'
  ) ON CONFLICT (source, external_id) WHERE source IS NOT NULL AND external_id IS NOT NULL DO NOTHING;
  INSERT INTO pins (kind, point, title, note, created_by, source, external_id, import_type)
  VALUES (
    'view'::pin_kind,
    ST_SetSRID(ST_MakePoint(-73.51434, 44.4015321), 4326)::geography,
    'Viewpoint',
    NULL,
    owner_id,
    'adk-import',
    '1135',
    'viewpoints'
  ) ON CONFLICT (source, external_id) WHERE source IS NOT NULL AND external_id IS NOT NULL DO NOTHING;
  INSERT INTO pins (kind, point, title, note, created_by, source, external_id, import_type)
  VALUES (
    'view'::pin_kind,
    ST_SetSRID(ST_MakePoint(-73.508943, 44.3974499), 4326)::geography,
    'Viewpoint',
    NULL,
    owner_id,
    'adk-import',
    '1136',
    'viewpoints'
  ) ON CONFLICT (source, external_id) WHERE source IS NOT NULL AND external_id IS NOT NULL DO NOTHING;
  INSERT INTO pins (kind, point, title, note, created_by, source, external_id, import_type)
  VALUES (
    'water'::pin_kind,
    ST_SetSRID(ST_MakePoint(-73.8740161, 44.3489283), 4326)::geography,
    'High Falls (Rainbow)',
    NULL,
    owner_id,
    'adk-import',
    '1137',
    'waterfalls'
  ) ON CONFLICT (source, external_id) WHERE source IS NOT NULL AND external_id IS NOT NULL DO NOTHING;
  INSERT INTO pins (kind, point, title, note, created_by, source, external_id, import_type)
  VALUES (
    'water'::pin_kind,
    ST_SetSRID(ST_MakePoint(-74.3294908, 44.1414137), 4326)::geography,
    'Upper Falls',
    NULL,
    owner_id,
    'adk-import',
    '1138',
    'waterfalls'
  ) ON CONFLICT (source, external_id) WHERE source IS NOT NULL AND external_id IS NOT NULL DO NOTHING;
  INSERT INTO pins (kind, point, title, note, created_by, source, external_id, import_type)
  VALUES (
    'water'::pin_kind,
    ST_SetSRID(ST_MakePoint(-73.9989754, 44.171929), 4326)::geography,
    'Rocky Falls',
    NULL,
    owner_id,
    'adk-import',
    '1139',
    'waterfalls'
  ) ON CONFLICT (source, external_id) WHERE source IS NOT NULL AND external_id IS NOT NULL DO NOTHING;
  INSERT INTO pins (kind, point, title, note, created_by, source, external_id, import_type)
  VALUES (
    'water'::pin_kind,
    ST_SetSRID(ST_MakePoint(-73.7189336, 44.1101045), 4326)::geography,
    'Shoebox Falls',
    NULL,
    owner_id,
    'adk-import',
    '1140',
    'waterfalls'
  ) ON CONFLICT (source, external_id) WHERE source IS NOT NULL AND external_id IS NOT NULL DO NOTHING;
  INSERT INTO pins (kind, point, title, note, created_by, source, external_id, import_type)
  VALUES (
    'water'::pin_kind,
    ST_SetSRID(ST_MakePoint(-74.5473537, 44.4207177), 4326)::geography,
    'Augerhole Falls',
    NULL,
    owner_id,
    'adk-import',
    '1141',
    'waterfalls'
  ) ON CONFLICT (source, external_id) WHERE source IS NOT NULL AND external_id IS NOT NULL DO NOTHING;
  INSERT INTO pins (kind, point, title, note, created_by, source, external_id, import_type)
  VALUES (
    'water'::pin_kind,
    ST_SetSRID(ST_MakePoint(-73.9292838, 44.1403995), 4326)::geography,
    'Indian Falls',
    NULL,
    owner_id,
    'adk-import',
    '1142',
    'waterfalls'
  ) ON CONFLICT (source, external_id) WHERE source IS NOT NULL AND external_id IS NOT NULL DO NOTHING;
  INSERT INTO pins (kind, point, title, note, created_by, source, external_id, import_type)
  VALUES (
    'water'::pin_kind,
    ST_SetSRID(ST_MakePoint(-73.8747628, 44.3482919), 4326)::geography,
    'High Falls (Main)',
    NULL,
    owner_id,
    'adk-import',
    '1143',
    'waterfalls'
  ) ON CONFLICT (source, external_id) WHERE source IS NOT NULL AND external_id IS NOT NULL DO NOTHING;
  INSERT INTO pins (kind, point, title, note, created_by, source, external_id, import_type)
  VALUES (
    'water'::pin_kind,
    ST_SetSRID(ST_MakePoint(-73.8693893, 44.2228762), 4326)::geography,
    'Waterfall',
    NULL,
    owner_id,
    'adk-import',
    '1144',
    'waterfalls'
  ) ON CONFLICT (source, external_id) WHERE source IS NOT NULL AND external_id IS NOT NULL DO NOTHING;
  INSERT INTO pins (kind, point, title, note, created_by, source, external_id, import_type)
  VALUES (
    'water'::pin_kind,
    ST_SetSRID(ST_MakePoint(-73.8704273, 44.2234111), 4326)::geography,
    'Cascade Falls',
    NULL,
    owner_id,
    'adk-import',
    '1145',
    'waterfalls'
  ) ON CONFLICT (source, external_id) WHERE source IS NOT NULL AND external_id IS NOT NULL DO NOTHING;
  INSERT INTO pins (kind, point, title, note, created_by, source, external_id, import_type)
  VALUES (
    'water'::pin_kind,
    ST_SetSRID(ST_MakePoint(-73.7601842, 44.1505721), 4326)::geography,
    'Roaring Brook Falls',
    NULL,
    owner_id,
    'adk-import',
    '1146',
    'waterfalls'
  ) ON CONFLICT (source, external_id) WHERE source IS NOT NULL AND external_id IS NOT NULL DO NOTHING;
  INSERT INTO pins (kind, point, title, note, created_by, source, external_id, import_type)
  VALUES (
    'water'::pin_kind,
    ST_SetSRID(ST_MakePoint(-73.8166927, 44.1296665), 4326)::geography,
    'Beaver Meadow Falls',
    NULL,
    owner_id,
    'adk-import',
    '1147',
    'waterfalls'
  ) ON CONFLICT (source, external_id) WHERE source IS NOT NULL AND external_id IS NOT NULL DO NOTHING;
  INSERT INTO pins (kind, point, title, note, created_by, source, external_id, import_type)
  VALUES (
    'water'::pin_kind,
    ST_SetSRID(ST_MakePoint(-73.7324286, 44.1387137), 4326)::geography,
    'Beede Brook Falls',
    NULL,
    owner_id,
    'adk-import',
    '1148',
    'waterfalls'
  ) ON CONFLICT (source, external_id) WHERE source IS NOT NULL AND external_id IS NOT NULL DO NOTHING;
  INSERT INTO pins (kind, point, title, note, created_by, source, external_id, import_type)
  VALUES (
    'water'::pin_kind,
    ST_SetSRID(ST_MakePoint(-73.9796404, 44.159267), 4326)::geography,
    'MacIntyre Falls',
    NULL,
    owner_id,
    'adk-import',
    '1149',
    'waterfalls'
  ) ON CONFLICT (source, external_id) WHERE source IS NOT NULL AND external_id IS NOT NULL DO NOTHING;
  INSERT INTO pins (kind, point, title, note, created_by, source, external_id, import_type)
  VALUES (
    'water'::pin_kind,
    ST_SetSRID(ST_MakePoint(-73.8823652, 44.1453187), 4326)::geography,
    'Bushnell Falls',
    NULL,
    owner_id,
    'adk-import',
    '1150',
    'waterfalls'
  ) ON CONFLICT (source, external_id) WHERE source IS NOT NULL AND external_id IS NOT NULL DO NOTHING;
  INSERT INTO pins (kind, point, title, note, created_by, source, external_id, import_type)
  VALUES (
    'water'::pin_kind,
    ST_SetSRID(ST_MakePoint(-73.8294866, 44.1183646), 4326)::geography,
    'Rainbow Falls',
    NULL,
    owner_id,
    'adk-import',
    '1151',
    'waterfalls'
  ) ON CONFLICT (source, external_id) WHERE source IS NOT NULL AND external_id IS NOT NULL DO NOTHING;
  INSERT INTO pins (kind, point, title, note, created_by, source, external_id, import_type)
  VALUES (
    'water'::pin_kind,
    ST_SetSRID(ST_MakePoint(-73.8112834, 44.1361435), 4326)::geography,
    'Wedge Brook Cascades',
    NULL,
    owner_id,
    'adk-import',
    '1152',
    'waterfalls'
  ) ON CONFLICT (source, external_id) WHERE source IS NOT NULL AND external_id IS NOT NULL DO NOTHING;
  INSERT INTO pins (kind, point, title, note, created_by, source, external_id, import_type)
  VALUES (
    'water'::pin_kind,
    ST_SetSRID(ST_MakePoint(-73.7820446, 44.1525671), 4326)::geography,
    'Russell Falls',
    NULL,
    owner_id,
    'adk-import',
    '1153',
    'waterfalls'
  ) ON CONFLICT (source, external_id) WHERE source IS NOT NULL AND external_id IS NOT NULL DO NOTHING;
  INSERT INTO pins (kind, point, title, note, created_by, source, external_id, import_type)
  VALUES (
    'water'::pin_kind,
    ST_SetSRID(ST_MakePoint(-74.0555247, 44.1980542), 4326)::geography,
    'Wanika Falls',
    NULL,
    owner_id,
    'adk-import',
    '1154',
    'waterfalls'
  ) ON CONFLICT (source, external_id) WHERE source IS NOT NULL AND external_id IS NOT NULL DO NOTHING;
  INSERT INTO pins (kind, point, title, note, created_by, source, external_id, import_type)
  VALUES (
    'water'::pin_kind,
    ST_SetSRID(ST_MakePoint(-73.9907254, 44.1019619), 4326)::geography,
    'Hanging Spear Falls',
    NULL,
    owner_id,
    'adk-import',
    '1155',
    'waterfalls'
  ) ON CONFLICT (source, external_id) WHERE source IS NOT NULL AND external_id IS NOT NULL DO NOTHING;
  INSERT INTO pins (kind, point, title, note, created_by, source, external_id, import_type)
  VALUES (
    'water'::pin_kind,
    ST_SetSRID(ST_MakePoint(-73.8642124, 44.3501713), 4326)::geography,
    'Waterfall',
    NULL,
    owner_id,
    'adk-import',
    '1156',
    'waterfalls'
  ) ON CONFLICT (source, external_id) WHERE source IS NOT NULL AND external_id IS NOT NULL DO NOTHING;
  INSERT INTO pins (kind, point, title, note, created_by, source, external_id, import_type)
  VALUES (
    'water'::pin_kind,
    ST_SetSRID(ST_MakePoint(-73.9151454, 44.311525), 4326)::geography,
    'Monument Falls',
    NULL,
    owner_id,
    'adk-import',
    '1157',
    'waterfalls'
  ) ON CONFLICT (source, external_id) WHERE source IS NOT NULL AND external_id IS NOT NULL DO NOTHING;
  INSERT INTO pins (kind, point, title, note, created_by, source, external_id, import_type)
  VALUES (
    'water'::pin_kind,
    ST_SetSRID(ST_MakePoint(-73.874314, 44.3485952), 4326)::geography,
    'High Falls (Mini)',
    NULL,
    owner_id,
    'adk-import',
    '1158',
    'waterfalls'
  ) ON CONFLICT (source, external_id) WHERE source IS NOT NULL AND external_id IS NOT NULL DO NOTHING;
  INSERT INTO pins (kind, point, title, note, created_by, source, external_id, import_type)
  VALUES (
    'water'::pin_kind,
    ST_SetSRID(ST_MakePoint(-73.8738315, 44.3491219), 4326)::geography,
    'High Falls (Climax)',
    NULL,
    owner_id,
    'adk-import',
    '1159',
    'waterfalls'
  ) ON CONFLICT (source, external_id) WHERE source IS NOT NULL AND external_id IS NOT NULL DO NOTHING;
  INSERT INTO pins (kind, point, title, note, created_by, source, external_id, import_type)
  VALUES (
    'water'::pin_kind,
    ST_SetSRID(ST_MakePoint(-73.8403823, 44.3664723), 4326)::geography,
    'The Flume Fall',
    NULL,
    owner_id,
    'adk-import',
    '1160',
    'waterfalls'
  ) ON CONFLICT (source, external_id) WHERE source IS NOT NULL AND external_id IS NOT NULL DO NOTHING;
  INSERT INTO pins (kind, point, title, note, created_by, source, external_id, import_type)
  VALUES (
    'water'::pin_kind,
    ST_SetSRID(ST_MakePoint(-73.8394064, 44.3671742), 4326)::geography,
    'Flume Falls',
    NULL,
    owner_id,
    'adk-import',
    '1161',
    'waterfalls'
  ) ON CONFLICT (source, external_id) WHERE source IS NOT NULL AND external_id IS NOT NULL DO NOTHING;
  INSERT INTO pins (kind, point, title, note, created_by, source, external_id, import_type)
  VALUES (
    'water'::pin_kind,
    ST_SetSRID(ST_MakePoint(-74.2085648, 44.1060343), 4326)::geography,
    'Millers Falls',
    NULL,
    owner_id,
    'adk-import',
    '1162',
    'waterfalls'
  ) ON CONFLICT (source, external_id) WHERE source IS NOT NULL AND external_id IS NOT NULL DO NOTHING;
  INSERT INTO pins (kind, point, title, note, created_by, source, external_id, import_type)
  VALUES (
    'water'::pin_kind,
    ST_SetSRID(ST_MakePoint(-74.3221959, 44.1465202), 4326)::geography,
    'Lower Falls',
    NULL,
    owner_id,
    'adk-import',
    '1163',
    'waterfalls'
  ) ON CONFLICT (source, external_id) WHERE source IS NOT NULL AND external_id IS NOT NULL DO NOTHING;
  INSERT INTO pins (kind, point, title, note, created_by, source, external_id, import_type)
  VALUES (
    'water'::pin_kind,
    ST_SetSRID(ST_MakePoint(-74.324032, 44.145), 4326)::geography,
    'Raquette Falls',
    NULL,
    owner_id,
    'adk-import',
    '1164',
    'waterfalls'
  ) ON CONFLICT (source, external_id) WHERE source IS NOT NULL AND external_id IS NOT NULL DO NOTHING;
  INSERT INTO pins (kind, point, title, note, created_by, source, external_id, import_type)
  VALUES (
    'water'::pin_kind,
    ST_SetSRID(ST_MakePoint(-73.7503081, 44.0838498), 4326)::geography,
    'Swimming hole and water fall',
    NULL,
    owner_id,
    'adk-import',
    '1165',
    'waterfalls'
  ) ON CONFLICT (source, external_id) WHERE source IS NOT NULL AND external_id IS NOT NULL DO NOTHING;
  INSERT INTO pins (kind, point, title, note, created_by, source, external_id, import_type)
  VALUES (
    'water'::pin_kind,
    ST_SetSRID(ST_MakePoint(-74.5449887, 44.128226), 4326)::geography,
    'Waterfall',
    NULL,
    owner_id,
    'adk-import',
    '1166',
    'waterfalls'
  ) ON CONFLICT (source, external_id) WHERE source IS NOT NULL AND external_id IS NOT NULL DO NOTHING;
  INSERT INTO pins (kind, point, title, note, created_by, source, external_id, import_type)
  VALUES (
    'water'::pin_kind,
    ST_SetSRID(ST_MakePoint(-73.7423513, 44.1374055), 4326)::geography,
    'Waterfall',
    NULL,
    owner_id,
    'adk-import',
    '1167',
    'waterfalls'
  ) ON CONFLICT (source, external_id) WHERE source IS NOT NULL AND external_id IS NOT NULL DO NOTHING;
  INSERT INTO pins (kind, point, title, note, created_by, source, external_id, import_type)
  VALUES (
    'water'::pin_kind,
    ST_SetSRID(ST_MakePoint(-73.6579652, 44.1239041), 4326)::geography,
    'Split Rock Falls',
    NULL,
    owner_id,
    'adk-import',
    '1168',
    'waterfalls'
  ) ON CONFLICT (source, external_id) WHERE source IS NOT NULL AND external_id IS NOT NULL DO NOTHING;
  INSERT INTO pins (kind, point, title, note, created_by, source, external_id, import_type)
  VALUES (
    'water'::pin_kind,
    ST_SetSRID(ST_MakePoint(-73.8693444, 44.3569874), 4326)::geography,
    'Upper Stag Brook Falls',
    NULL,
    owner_id,
    'adk-import',
    '1169',
    'waterfalls'
  ) ON CONFLICT (source, external_id) WHERE source IS NOT NULL AND external_id IS NOT NULL DO NOTHING;
  INSERT INTO pins (kind, point, title, note, created_by, source, external_id, import_type)
  VALUES (
    'water'::pin_kind,
    ST_SetSRID(ST_MakePoint(-73.8640891, 44.3551234), 4326)::geography,
    'Lower Stag Brook Falls',
    NULL,
    owner_id,
    'adk-import',
    '1170',
    'waterfalls'
  ) ON CONFLICT (source, external_id) WHERE source IS NOT NULL AND external_id IS NOT NULL DO NOTHING;
  INSERT INTO pins (kind, point, title, note, created_by, source, external_id, import_type)
  VALUES (
    'water'::pin_kind,
    ST_SetSRID(ST_MakePoint(-73.8321924, 44.0777143), 4326)::geography,
    'The Falls',
    NULL,
    owner_id,
    'adk-import',
    '1171',
    'waterfalls'
  ) ON CONFLICT (source, external_id) WHERE source IS NOT NULL AND external_id IS NOT NULL DO NOTHING;
  INSERT INTO pins (kind, point, title, note, created_by, source, external_id, import_type)
  VALUES (
    'water'::pin_kind,
    ST_SetSRID(ST_MakePoint(-73.8212822, 44.0997302), 4326)::geography,
    'Fairy Ladder Falls',
    NULL,
    owner_id,
    'adk-import',
    '1172',
    'waterfalls'
  ) ON CONFLICT (source, external_id) WHERE source IS NOT NULL AND external_id IS NOT NULL DO NOTHING;
  INSERT INTO pins (kind, point, title, note, created_by, source, external_id, import_type)
  VALUES (
    'water'::pin_kind,
    ST_SetSRID(ST_MakePoint(-73.8091176, 44.1270163), 4326)::geography,
    'Artists Falls',
    NULL,
    owner_id,
    'adk-import',
    '1173',
    'waterfalls'
  ) ON CONFLICT (source, external_id) WHERE source IS NOT NULL AND external_id IS NOT NULL DO NOTHING;
  INSERT INTO pins (kind, point, title, note, created_by, source, external_id, import_type)
  VALUES (
    'water'::pin_kind,
    ST_SetSRID(ST_MakePoint(-74.544932, 44.1287816), 4326)::geography,
    'Waterfall',
    NULL,
    owner_id,
    'adk-import',
    '1174',
    'waterfalls'
  ) ON CONFLICT (source, external_id) WHERE source IS NOT NULL AND external_id IS NOT NULL DO NOTHING;
  INSERT INTO pins (kind, point, title, note, created_by, source, external_id, import_type)
  VALUES (
    'water'::pin_kind,
    ST_SetSRID(ST_MakePoint(-73.7947761, 44.2352972), 4326)::geography,
    'Hulls Falls',
    NULL,
    owner_id,
    'adk-import',
    '1175',
    'waterfalls'
  ) ON CONFLICT (source, external_id) WHERE source IS NOT NULL AND external_id IS NOT NULL DO NOTHING;
  INSERT INTO pins (kind, point, title, note, created_by, source, external_id, import_type)
  VALUES (
    'water'::pin_kind,
    ST_SetSRID(ST_MakePoint(-73.6134832, 44.2215026), 4326)::geography,
    'Waterfall',
    NULL,
    owner_id,
    'adk-import',
    '1176',
    'waterfalls'
  ) ON CONFLICT (source, external_id) WHERE source IS NOT NULL AND external_id IS NOT NULL DO NOTHING;
END $$;
