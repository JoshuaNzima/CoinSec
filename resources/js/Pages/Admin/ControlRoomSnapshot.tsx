import DashboardSectionPage, { type DashboardSectionPageProps } from './DashboardSectionPage';

export default function ControlRoomSnapshot(props: DashboardSectionPageProps) {
  return <DashboardSectionPage {...props} section="controlRoom" title="Control Room Overview" />;
}
