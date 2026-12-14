-- Spring 2027 plan, brought in line with the schedule settled on Dec 2, 2026 (10 courses, 24.5 credits).
-- Data only. Applied to the live database on Dec 14, 2026.
--
-- 1. The two ULI Hines courses leave the plan. AAP Student Services wrote on Nov 11 and Nov 13, 2026 that
--    Matt has no student status in Winter 2027 (BA finished, Baker starts in spring), so he cannot enroll
--    in REAL 6596 (winter) or REAL 6597 (spring). He still competes, without credit.
--    Rows removed (to restore, insert them again and map each to baker-free in satisfactions):
--      id 119  term by1wi  REAL 6596  "Real Estate Competitions I: ULI Hines"   1 credit    planned
--      id 118  term by1sp  REAL 6597  "Real Estate Competitions II: ULI Hines"  0.5 credit  planned
-- 2. The Winter 2027 term goes too, since it held only REAL 6596. Its row was
--      id by1wi, name 'Winter 2027 · Baker', career grad, kind winter, 2026-12-28 to 2027-01-23, sort 21.
--    Spring 2027 is the first Baker term.
-- 3. REAL 6580 section 002 now has an instructor on the Spring 2027 roster (Peter Dugo). It was blank.
-- 4. HADM 6990 (special study with Quagliata) counts as a Baker free elective. Tania Sharpsteen confirmed
--    that on Nov 30, 2026, and the petition to count it toward Leadership and Management was denied on
--    Dec 7, 2026. The course had no requirement mapping and its note still called the course number a guess.

delete from carnelian.enrollments where id in (118, 119) and code in ('REAL 6597', 'REAL 6596');

delete from carnelian.terms t where t.id = 'by1wi'
  and not exists (select 1 from carnelian.enrollments e where e.term_id = t.id);

update carnelian.enrollments
set meetings = jsonb_set(meetings, '{0,instructor}', '"Peter Dugo"')
where id = 98 and code = 'REAL 6580' and meetings->0->>'section' = '002';

update carnelian.enrollments
set notes = 'Agreed with Quagliata Nov 24, 2026: 3 credits, letter grade, full semester, weekly meeting. Quagliata approved the Special Studies Project Application on Dec 3, 2026. The Spring 2027 roster lists HADM 6990 IND 601 (class number 15734, instructor consent). Counts as a Baker free elective (Tania Sharpsteen, Nov 30). The petition to count it toward Leadership and Management was denied on Dec 7, 2026.'
where id = 126 and code = 'HADM 6990';

insert into carnelian.satisfactions (enrollment_id, requirement_id)
select 126, 'baker-free'
where not exists (select 1 from carnelian.satisfactions where enrollment_id = 126);
