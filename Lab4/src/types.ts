export type RootStackParamList = {
  Notes: { notificationId?: string } | undefined;
  Notifications: undefined;
};

export type Note = {
  id: string;
  text: string;
  createdAt: Date | null;
  pending: boolean;
};
export type PushStatus = {
  state: 'loading' | 'ready' | 'denied' | 'error';
  detail?: string;
};
