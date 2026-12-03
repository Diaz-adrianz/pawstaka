import type { RouteObject } from 'react-router-dom';
import ProfilePage from './profile/profile.page';
import ProfileLayout from './profile/profile.layout';
import ProfileMemberPage from './profile/profile-member.page';
import ProfileAccountsPage from './profile/profile-accounts.page';
import ProfileSessionsPage from './profile/profile-sessions.page';
import SettingsLayout from './settings/settings.layout';
import SettingsPage from './settings/settings.page';
import NotificationsPage from './notifications/notifications.page';
import HomePage from './home.page';
import CatalogPage from './catalog/catalog.page';
// import MyLoansPage from './loans/my-loans.page';
import { AuthRoute } from '@/components/shared/auth';
import SettingsNotificationPage from './settings/settings-notification.page';
import MyLoansPage from './loans/my-loans.page';

const homeRoutes: RouteObject[] = [
  {
    path: '',
    element: <HomePage />,
  },
  {
    path: 'profile',
    element: (
      <AuthRoute>
        <ProfileLayout />
      </AuthRoute>
    ),
    children: [
      {
        path: '',
        element: <ProfilePage />,
      },
      {
        path: 'member',
        element: <ProfileMemberPage />,
      },
      {
        path: 'accounts',
        element: <ProfileAccountsPage />,
      },
      {
        path: 'sessions',
        element: <ProfileSessionsPage />,
      },
    ],
  },
  {
    path: 'settings',
    element: (
      <AuthRoute>
        <SettingsLayout />
      </AuthRoute>
    ),
    children: [
      {
        path: '',
        element: <SettingsPage />,
      },
      {
        path: 'notification',
        element: <SettingsNotificationPage />,
      },
    ],
  },
  {
    path: 'notifications',
    element: (
      <AuthRoute>
        <NotificationsPage />
      </AuthRoute>
    ),
  },
  {
    path: 'catalog',
    element: (
      <AuthRoute>
        <CatalogPage />
      </AuthRoute>
    ),
  },
  {
    path: 'loans',
    element: (
      <AuthRoute>
        <MyLoansPage />
      </AuthRoute>
    ),
  },
];

export default homeRoutes;