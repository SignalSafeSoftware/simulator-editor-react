"""Exercise completion decisions against incomplete and contradictory evidence."""
from __future__ import annotations
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch
import verify_sonar as verifier


def complete() -> dict[str, str]:
    values = {}
    for prefix in ('', 'new_'):
        values.update({prefix+'lines_to_cover':'12', prefix+'uncovered_lines':'0',
                       prefix+'conditions_to_cover':'6', prefix+'uncovered_conditions':'0',
                       prefix+'coverage':'100.0', prefix+'security_hotspots':'0',
                       prefix+'sca_count_any_issue':'0'})
    return values


class Decisions(unittest.TestCase):
    def test_complete_evidence_passes(self):
        self.assertEqual(verifier.policy_failures(complete(), [], []), [])

    def test_rounded_badge_cannot_hide_uncovered_lines_or_conditions(self):
        for metric in ('uncovered_lines','uncovered_conditions','new_uncovered_lines','new_uncovered_conditions'):
            with self.subTest(metric=metric):
                values=complete(); values[metric]='1'
                self.assertTrue(verifier.policy_failures(values, [], []))

    def test_missing_coverage_or_risk_inventory_is_unknown(self):
        for metric in ('lines_to_cover','uncovered_lines','conditions_to_cover','uncovered_conditions',
                       'new_lines_to_cover','coverage','sca_count_any_issue','new_sca_count_any_issue','security_hotspots'):
            with self.subTest(metric=metric):
                values=complete(); del values[metric]
                with self.assertRaises(verifier.VerificationError):
                    verifier.policy_failures(values, [], [])

    def test_zero_new_lines_is_not_applicable(self):
        values=complete()
        for key in ('lines_to_cover','uncovered_lines'):
            values['new_'+key]='0'
        for key in ('new_coverage','new_conditions_to_cover','new_uncovered_conditions'):
            del values[key]
        self.assertEqual(verifier.policy_failures(values, [], []), [])

    def test_any_active_or_accepted_code_issue_fails(self):
        for status in ('OPEN','CONFIRMED','ACCEPTED'):
            with self.subTest(status=status):
                self.assertTrue(verifier.policy_failures(complete(), [{'key':'one','issueStatus':status}], []))

    def test_each_dependency_scope_and_hotspot_review_are_enforced(self):
        for key in ('sca_count_any_issue','new_sca_count_any_issue'):
            values=complete(); values[key]='1'
            self.assertTrue(verifier.policy_failures(values, [], []))
        for prefix in ('', 'new_'):
            values=complete(); values[prefix+'security_hotspots']='1'
            with self.assertRaises(verifier.VerificationError):
                verifier.policy_failures(values, [], [])
            values[prefix+'security_hotspots_reviewed']='99.9'
            self.assertTrue(verifier.policy_failures(values, [], []))
            values[prefix+'security_hotspots_reviewed']='100'
            self.assertEqual(verifier.policy_failures(values, [], []), [])

    def test_only_explicit_gate_sca_values_can_replace_missing_measures(self):
        values=complete(); del values['sca_count_any_issue']
        condition={'metricKey':'sca_count_any_issue','actualValue':'0'}
        self.assertEqual(verifier.policy_failures(values, [], [condition]), [])
        with self.assertRaises(verifier.VerificationError):
            verifier.policy_failures(values, [], [{'metricKey':'sca_count_any_issue','status':'OK'}])

    def test_invalid_numeric_counters_fail(self):
        for value in ('NaN','Infinity','-1','garbage',False,None):
            with self.subTest(value=value), self.assertRaises(verifier.VerificationError):
                verifier.number(value,'example')
        for value in ('0.5','99'):
            values=complete(); values['uncovered_lines']=value
            with self.assertRaises(verifier.VerificationError):
                verifier.policy_failures(values, [], [])

    def test_modern_and_period_measure_shapes(self):
        rows=[{'metric':'coverage','value':'100'}, {'metric':'new_coverage','period':{'value':'100'}},
              {'metric':'new_lines_to_cover','periods':[{'index':1,'value':'12'}]}]
        self.assertEqual(verifier.measures_by_key({'component':{'measures':rows}}),
                         {'coverage':'100','new_coverage':'100','new_lines_to_cover':'12'})
        with self.assertRaises(verifier.VerificationError):
            verifier.measures_by_key({'component':{'measures':rows+rows}})

    def test_scanner_report_identity_and_scope(self):
        with tempfile.TemporaryDirectory() as directory:
            path=Path(directory)/'report-task.txt'
            path.write_text('serverUrl=https://sonarcloud.io\nprojectKey=example\nceTaskId=task-1\ndashboardUrl=https://sonarcloud.io/dashboard?id=example&pullRequest=42\n')
            self.assertEqual(verifier.report_task(path,'example',{'pullRequest':'42'})['ceTaskId'],'task-1')
            for project,scope in [('wrong',{'pullRequest':'42'}),('example',{'pullRequest':'43'}),('example',{'branch':'main'})]:
                with self.assertRaises(verifier.VerificationError):
                    verifier.report_task(path,project,scope)

    def test_paginated_inventory_does_not_ignore_second_page(self):
        client=verifier.Client('test-only-token')
        pages=[{'issues':[{'key':'a'}],'paging':{'total':2}},
               {'issues':[{'key':'b','issueStatus':'ACCEPTED'}],'paging':{'total':2}}]
        with patch.object(client,'read',side_effect=pages):
            self.assertEqual([r['key'] for r in client.pages('issues/search','issues',{})],['a','b'])

    def test_incomplete_unstable_or_duplicate_pages_fail(self):
        for pages in ([{'issues':[],'paging':{'total':1}}],
                      [{'issues':[],'paging':{}}],
                      [{'issues':[{'key':'a'}],'paging':{'total':2}}, {'issues':[{'key':'a'}],'paging':{'total':2}}],
                      [{'issues':[{'key':'a'}],'paging':{'total':2}}, {'issues':[{'key':'b'}],'paging':{'total':3}}]):
            client=verifier.Client('test-only-token')
            with self.subTest(pages=pages), patch.object(client,'read',side_effect=pages), self.assertRaises(verifier.VerificationError):
                client.pages('issues/search','issues',{})


if __name__ == '__main__':
    unittest.main()
