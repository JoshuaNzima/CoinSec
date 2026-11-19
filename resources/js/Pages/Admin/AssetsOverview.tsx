import DashboardSectionPage, { type DashboardSectionPageProps } from './DashboardSectionPage';

export default function AssetsOverview(props: DashboardSectionPageProps) {
  return <DashboardSectionPage {...props} section="assets" title="Assets Overview" />;
}
