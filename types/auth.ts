export interface ApiProfileUser {
  _id: string;
  name: string;
  email: string;
  mobile_number?: string;
  bio?: string;
}

export interface ApiProfile {
  _id: string;
  business: string;
  permissions: string[];
  role: string;
  status: string;
  user: ApiProfileUser;
}
