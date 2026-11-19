import DashboardSectionPage, { type DashboardSectionPageProps } from './DashboardSectionPage';

export default function HrMetrics(props: DashboardSectionPageProps) {
  return <DashboardSectionPage {...props} section="hr" title="Human Resources Overview" />;
}
