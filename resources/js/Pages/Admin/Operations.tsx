import DashboardSectionPage, { type DashboardSectionPageProps } from './DashboardSectionPage';

export default function Operations(props: DashboardSectionPageProps) {
  return <DashboardSectionPage {...props} section="operations" title="Operations Overview" />;
}
