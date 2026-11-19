import DashboardSectionPage, { type DashboardSectionPageProps } from './DashboardSectionPage';

export default function FinanceSnapshot(props: DashboardSectionPageProps) {
  return <DashboardSectionPage {...props} section="finance" title="Finance Overview" />;
}
