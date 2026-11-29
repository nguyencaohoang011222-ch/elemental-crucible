-- Elemental Arena: máy tạo mã quà gem để phát cho bạn bè.
-- Chạy file này MỘT lần (sau redeem.sql): SQL Editor → New query → dán toàn bộ → Run.
-- Sau đó muốn phát mã chỉ cần chạy một dòng ở cuối file.

-- tạo `so_luong` mã ngẫu nhiên, mỗi mã `gem` gem, dùng được một lần, hết hạn sau `so_ngay` ngày (0 = không hết hạn)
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
-- chỉ chạy được trong SQL Editor: người chơi không gọi được qua API
revoke all on function public.make_codes(int, int, text, int) from public, anon, authenticated;

-- ---------- cách dùng (bỏ hai dấu -- ở đầu dòng muốn chạy) ----------
-- 1 mã 500 gem cho một thằng bạn, hạn 30 ngày:
--   select * from public.make_codes(500, 1, 'cho Nam');
-- 5 mã, mỗi mã 200 gem, hạn 7 ngày:
--   select * from public.make_codes(200, 5, 'keo tra sua', 7);
-- xem mã nào đã được đổi và ai đổi:
--   select c.code, c.gems, c.note, c.uses, p.nickname, r.at from public.codes c left join public.redemptions r on r.code = c.code left join public.profiles p on p.id = r.user_id order by c.created_at desc;
-- huỷ một mã chưa dùng:
--   delete from public.codes where code = 'EA-XXXX-XXXX' and uses = 0;
