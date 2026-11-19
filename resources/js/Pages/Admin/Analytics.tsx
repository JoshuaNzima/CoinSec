import DashboardSectionPage, { type DashboardSectionPageProps } from './DashboardSectionPage';

export default function Analytics(props: DashboardSectionPageProps) {
  return <DashboardSectionPage {...props} section="analytics" title="Analytics Overview" />;
}
