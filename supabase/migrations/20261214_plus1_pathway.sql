-- Plus 1 Pathway: Fall 2026 is an undergrad term, and each undergrad-term course records how Baker uses it.
--
-- Student Center files Fall 2026 under the Undergraduate career, so its grades count in the undergrad GPA
-- and never in the Baker GPA. The signed Plus 1 Pathway form (Dec 10, 2026) lists how each undergrad-term
-- course reaches Baker. counts_toward now holds that route for a course in an undergrad term:
--   'both'  = double counted: credits count for the BA and for Baker (Baker allows 12 such credits)
--   'grad'  = extra: credits count for Baker only, beyond the BA's requirements
--   'waive' = waives a Baker requirement: credits stay with the BA, none go to Baker
--   null    = a BA course Baker does not use ('undergrad' is the old spelling of the same thing)
-- A Baker-term course counts toward Baker only, whatever this column says.
--
-- Before this migration: term by1fa was named 'Fall 2026 · Baker' with career 'grad'; ASIAN 4377 and
-- SPAN 1502 in by1fa had counts_toward 'undergrad'; every other row touched here had counts_toward null.

alter table carnelian.enrollments drop constraint if exists enrollments_counts_toward_check;
alter table carnelian.enrollments add constraint enrollments_counts_toward_check
  check (counts_toward in ('undergrad', 'grad', 'both', 'waive'));

update carnelian.terms set career = 'undergrad', name = 'Fall 2026' where id = 'by1fa';

-- Fall 2026 graduate courses: extra credits beyond the BA's 120 (form: "Double Counting: No").
update carnelian.enrollments set counts_toward = 'grad'
where term_id = 'by1fa' and coalesce(role, 'course') = 'course'
  and code in ('REAL 5560', 'REAL 5561', 'REAL 6640', 'REAL 6101', 'REAL 5370', 'REAL 5950', 'REAL 6595', 'REAL 6901');

-- Fall 2026 A&S courses are plain BA courses now that the term itself is undergrad.
update carnelian.enrollments set counts_toward = null
where term_id = 'by1fa' and code in ('ASIAN 4377', 'SPAN 1502');

-- Fall 2025 graduate courses double counted for both degrees (6.5 of the 12 allowed credits).
update carnelian.enrollments set counts_toward = 'both'
where term_id = 'fa25' and code in ('HADM 6205', 'HADM 6210', 'REAL 5370');

-- Spring 2025 courses that waive REAL 6200 Principles and HADM 6870 Real Estate Law.
update carnelian.enrollments set counts_toward = 'waive'
where term_id = 'sp25' and code in ('HADM 4200', 'HADM 4870');
