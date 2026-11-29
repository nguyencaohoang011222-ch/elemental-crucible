-- Elemental Arena: mã quà gem dùng chung (ai nhập cũng nhận, kể cả khách không đăng nhập) + máy tạo mã riêng.
-- Chạy file này sau redeem.sql: SQL Editor → New query → dán toàn bộ → Run. Chạy lại nhiều lần cũng được.
-- Nếu có chạy lại redeem.sql thì chạy lại file này (và version.sql).

-- open = true: mã dùng chung, khách cũng đổi được
alter table public.codes add column if not exists open boolean not null default false;

-- đổi mã:
--  · mã dùng chung (open): ai cũng đổi được; tài khoản đăng nhập mỗi người một lần, khách thì máy tự nhớ đã dùng
--  · mã thường: phải đăng nhập, mỗi tài khoản một lần
create or replace function public.redeem_code(c text) returns json
language plpgsql security definer set search_path = public as $$
declare r public.codes%rowtype; uid uuid := auth.uid();
begin
  select * into r from public.codes where code = upper(trim(c)) for update;
  if not found then return json_build_object('error', 'Unknown code.'); end if;
  if uid is null and not r.open then return json_build_object('error', 'Sign in with Google to use this code.'); end if;
  if r.expires_at is not null and r.expires_at < now() then return json_build_object('error', 'This code has expired.'); end if;
  if r.uses >= r.max_uses then return json_build_object('error', 'This code has been used up.'); end if;
  if uid is not null then
    if exists (select 1 from public.redemptions where user_id = uid and code = r.code) then return json_build_object('error', 'You already used this code.'); end if;
    insert into public.redemptions (user_id, code) values (uid, r.code);
  end if;
  update public.codes set uses = uses + 1 where code = r.code;
  return json_build_object('kind', 'gems', 'gems', r.gems, 'code', r.code);
end $$;
revoke all on function public.redeem_code(text) from public;
grant execute on function public.redeem_code(text) to anon, authenticated;

-- tạo (hoặc sửa) một mã dùng chung với tên bạn tự đặt; so_ngay = 0 là không hết hạn
create or replace function public.make_shared_code(ma text, gem int, so_ngay int default 0, ghi_chu text default null)
returns table (ma_qua text, gem_moi_nguoi int, het_han timestamptz)
language plpgsql set search_path = public as $$
declare m text := upper(trim(ma)); han timestamptz := case when so_ngay > 0 then now() + so_ngay * interval '1 day' end;
begin
  if m !~ '^[A-Z0-9-]{4,24}$' then raise exception 'mã gồm 4–24 chữ, số hoặc dấu gạch'; end if;
  if gem < 1 or gem > 100000 then raise exception 'gem phải từ 1 đến 100000'; end if;
  insert into public.codes (code, gems, max_uses, expires_at, note, open) values (m, gem, 1000000, han, ghi_chu, true)
  on conflict (code) do update set gems = excluded.gems, max_uses = excluded.max_uses, expires_at = excluded.expires_at, note = excluded.note, open = true;
  ma_qua := m; gem_moi_nguoi := gem; het_han := han; return next;
end $$;

-- tạo `so_luong` mã ngẫu nhiên dùng một lần (phải đăng nhập mới đổi được)
create or replace function public.make_codes(gem int, so_luong int default 1, ghi_chu text default null, so_ngay int default 30)
returns table (ma text, gem_moi_ma int, het_han timestamptz)
language plpgsql set search_path = public as $$
declare c text; han timestamptz := case when so_ngay > 0 then now() + so_ngay * interval '1 day' end; i int;
begin
  if gem < 1 or gem > 100000 then raise exception 'gem phải từ 1 đến 100000'; end if;
  if so_luong < 1 or so_luong > 100 then raise exception 'so_luong phải từ 1 đến 100'; end if;
  for i in 1..so_luong loop
    c := upper(replace(gen_random_uuid()::text, '-', ''));
    c := 'EA-' || substr(c, 1, 4) || '-' || substr(c, 5, 4);
    insert into public.codes (code, gems, max_uses, expires_at, note) values (c, gem, 1, han, ghi_chu);
    ma := c; gem_moi_ma := gem; het_han := han; return next;
  end loop;
end $$;
-- tạo mã chỉ chạy được trong SQL Editor: người chơi không gọi được qua API
revoke all on function public.make_codes(int, int, text, int) from public, anon, authenticated;
revoke all on function public.make_shared_code(text, int, int, text) from public, anon, authenticated;

-- ---------- cách dùng (bỏ hai dấu -- ở đầu dòng muốn chạy) ----------
-- mã dùng chung ANHEM500: ai nhập cũng được 500 gem, không hết hạn:
--   select * from public.make_shared_code('ANHEM500', 500);
-- mã dùng chung có hạn 7 ngày:
--   select * from public.make_shared_code('TRASUA', 300, 7);
-- tắt một mã:
--   update public.codes set expires_at = now() where code = 'ANHEM500';
-- xem số lần đã đổi:   select code, gems, uses, open, expires_at, note from public.codes order by created_at desc;
-- 5 mã riêng dùng một lần, mỗi mã 200 gem:
--   select * from public.make_codes(200, 5);
