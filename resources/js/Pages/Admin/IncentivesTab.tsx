import DashboardSectionPage, { type DashboardSectionPageProps } from './DashboardSectionPage';

export default function IncentivesTab(props: DashboardSectionPageProps) {
  return <DashboardSectionPage {...props} section="incentives" title="Incentives Overview" />;
}
