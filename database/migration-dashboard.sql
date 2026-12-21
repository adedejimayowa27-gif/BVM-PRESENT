-- Run once, after schema.sql and policies.sql. Existing records are kept.
alter table mentees add column status text not null default 'draft' check (status in ('draft','published','sent','revoked'));
update mentees set status = 'published' where is_published;
alter table access_tokens add column token text unique; -- admin-only through RLS, so links can be copied later

create function new_link(p_id uuid) returns text language plpgsql set search_path = public as $$
declare t text := replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', '');
begin
  if not is_admin() then raise exception 'Not authorised'; end if;
  delete from access_tokens where mentee_id = p_id;
  insert into access_tokens (mentee_id, token, token_hash) values (p_id, t, encode(sha256(convert_to(t,'UTF8')),'hex'));
  return t;
end $$;

create function complete(p_id uuid) returns boolean language sql stable set search_path = public as $$
  select exists (select 1 from christmas_messages c join recognition_awards a using (mentee_id)
    where mentee_id = p_id and trim(c.body) <> '' and trim(a.title) <> '' and trim(a.citation) <> '') $$;

create function save_present(p_id uuid, p_name text, p_message text, p_remarks text, p_title text, p_citation text)
returns uuid language plpgsql set search_path = public as $$
declare v uuid := p_id;
begin
  if not is_admin() then raise exception 'Not authorised'; end if;
  if v is null then
    insert into mentees (full_name) values (p_name) returning id into v;
    perform new_link(v);
  else
    update mentees set full_name = p_name where id = v;
    if not found then raise exception 'This record no longer exists'; end if;
  end if;
  insert into christmas_messages (mentee_id, body, remarks) values (v, p_message, nullif(p_remarks,''))
    on conflict (mentee_id) do update set body = excluded.body, remarks = excluded.remarks;
  insert into recognition_awards (mentee_id, title, citation) values (v, p_title, p_citation)
    on conflict (mentee_id) do update set title = excluded.title, citation = excluded.citation;
  if (select status from mentees where id = v) in ('published','sent') and not complete(v) then
    raise exception 'A published present needs a message, award title and citation';
  end if;
  return v;
end $$;

create function set_status(p_id uuid, p_status text) returns void language plpgsql set search_path = public as $$
declare old text;
begin
  if not is_admin() then raise exception 'Not authorised'; end if;
  select status into old from mentees where id = p_id;
  if p_status in ('published','sent') and not complete(p_id) then
    raise exception 'Add the message, award title and citation first';
  end if;
  if old = 'revoked' and p_status <> 'revoked' then perform new_link(p_id); end if;
  update mentees set status = p_status where id = p_id;
end $$;

revoke execute on function new_link(uuid), complete(uuid), save_present(uuid,text,text,text,text,text), set_status(uuid,text) from public, anon;
grant execute on function new_link(uuid), complete(uuid), save_present(uuid,text,text,text,text,text), set_status(uuid,text) to authenticated;
