begin;
do $$
declare
  v uuid; v2 uuid; a uuid; b uuid; c uuid;
  casos text[];
  caso text;
begin
  perform set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-000000000001","role":"authenticated"}', true);
  v := public.create_versus('Pregunta uno', array['A','B']);
  v2 := public.create_versus('Pregunta dos', array['C','D']);
  select id into a from public.options where versus_id = v and ordinal = 1;
  select id into b from public.options where versus_id = v and ordinal = 2;
  select id into c from public.options where versus_id = v2 and ordinal = 1;
  perform public.cast_vote(a, b);
  assert (select rating from public.options where id = a) = 1016, 'ganador 1016';
  assert (select rating from public.options where id = b) = 984, 'perdedor 984';
  assert (select wins from public.options where id = a) = 1, 'wins 1';

  casos := array[
    format('select public.cast_vote(%L,%L)', a, b),
    format('select public.cast_vote(%L,%L)', b, a),
    format('select public.cast_vote(%L,%L)', a, a),
    format('select public.cast_vote(%L,%L)', a, c),
    'select public.create_versus(''Pregunta'', array[''A''])',
    'select public.create_versus(''Pregunta'', array[''1'',''2'',''3'',''4'',''5'',''6'',''7'',''8'',''9''])',
    'select public.create_versus(''Pregunta'', array[''Sí'',''sí''])',
    'select public.create_versus(''Pregunta'', array[''A'',''  ''])'
  ];
  foreach caso in array casos loop
    begin
      execute caso;
      raise exception using errcode = 'XX999', message = 'debio fallar: ' || caso;
    exception when others then
      if sqlstate = 'XX999' then raise; end if;
    end;
  end loop;

  -- el navegador no puede escribir puntajes
  set local role authenticated;
  begin
    update public.options set rating = 9999 where id = a;
    raise exception using errcode = 'XX999', message = 'update directo permitido';
  exception when insufficient_privilege then null;
  end;
  reset role;

  perform set_config('request.jwt.claims', '', true);
  begin
    perform public.cast_vote(a, b);
    raise exception using errcode = 'XX999', message = 'voto sin sesion permitido';
  exception when others then
    if sqlstate = 'XX999' then raise; end if;
  end;
end $$;
select 'ok' as pruebas;
rollback;
