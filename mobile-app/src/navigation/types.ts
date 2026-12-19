import { Job } from '../types/models';

export type RootStackParamList = {
  Splash: undefined;
  Onboarding: undefined;
  Login: undefined;
  Register: undefined;
  OtpVerification: { phoneNo: string; initialOtp: string };
  CreateProfile: { phoneNo: string };
  Permissions: { steps?: Array<'notifications' | 'location' | 'files'> } | undefined;
  MainTabs: undefined;
  JobDetails: { jobId: number; initialJob?: Job };
  CategoryJobs: { slug: string; title?: string; q?: string; location?: string };
  Companies: undefined;
  Services: undefined;
  Financial: undefined;
  Contact: { subject?: string } | undefined;
  EditSeekerProfile: undefined;
  Notifications: undefined;
  SkillTest: undefined;
  EmployerListings: undefined;
};
