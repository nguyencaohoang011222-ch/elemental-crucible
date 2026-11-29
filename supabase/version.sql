-- Elemental Arena: bảng xếp hạng chia theo phiên bản. KHÔNG xoá dữ liệu cũ.
-- Chạy sau schema.sql và redeem.sql (nếu chạy lại redeem.sql thì chạy lại file này): Supabase Dashboard → SQL Editor → New query → dán toàn bộ → Run. Chạy lại nhiều lần cũng được.

-- mỗi lượt chơi ghi phiên bản luật. MỌI lượt đã có tới lúc này là 0.1; bảng 0.2 bắt đầu trống.
alter table public.runs add column if not exists version text not null default '0.1';
update public.runs set version = '0.1' where created_at < timestamptz '2026-11-29 09:09:19+00';
-- lượt gửi từ giờ (kể cả từ máy khách chưa kịp tải bản mới, không ghi phiên bản) là 0.2
alter table public.runs alter column version set default '0.2';
create index if not exists runs_version_idx on public.runs (version, stage desc, time_s asc);

-- bảng xếp hạng: thành tích tốt nhất của mỗi người TRONG TỪNG phiên bản, hạng tính riêng từng phiên bản
drop view if exists public.leaderboard;
create view public.leaderboard with (security_invoker = true) as
select b.user_id, p.nickname, b.stage, b.time_s, b.cls, b.won, b.created_at, b.version,
       rank() over (partition by b.version order by b.stage desc, b.time_s asc) as rank
from (
  select distinct on (user_id, version) user_id, version, stage, time_s, cls, won, created_at
  from public.runs
  order by user_id, version, stage desc, time_s asc, created_at asc
) b
join public.profiles p on p.id = b.user_id;
grant select on public.leaderboard to anon, authenticated;

-- mùa Brutal: không tính lượt của bản 0.1 (sức mạnh cũ)
create or replace function public.season_board(n int, lim int default 50)
returns table (rank bigint, user_id uuid, nickname text, points int, runs int, best_stage int, wins int)
language sql stable as $$
  with c as (select epoch + (n - 1) * days * interval '1 day' as s, epoch + n * days * interval '1 day' as e from public.season_config),
  r as (
    select ru.user_id, ru.stage, ru.won,
           ru.stage * 10 + case when ru.won then 150 + greatest(0, 120 - ru.time_s / 30) else 0 end as pts
    from public.runs ru, c
    where ru.difficulty = 'HARD' and ru.version <> '0.1' and ru.created_at >= c.s and ru.created_at < c.e and ru.time_s >= ru.stage * 20
      and exists (select 1 from public.entitlements en where en.user_id = ru.user_id and en.brutal)
  ),
  k as (select r.*, row_number() over (partition by r.user_id order by r.pts desc) as i from r)
  select rank() over (order by sum(k.pts) desc, max(k.stage) desc), k.user_id, p.nickname, sum(k.pts)::int, count(*)::int, max(k.stage), sum(case when k.won then 1 else 0 end)::int
  from k join public.profiles p on p.id = k.user_id
  where k.i <= 10
  group by k.user_id, p.nickname
  order by 1
  limit lim
$$;
grant execute on function public.season_board(int, int) to anon, authenticated;

-- ---------- (tuỳ chọn) xoá sạch mọi lượt chơi cũ, KHÔNG khôi phục được. Chỉ chạy nếu thật sự muốn: ----------
--   delete from public.runs where version = '0.1';
