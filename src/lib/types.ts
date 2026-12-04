export type ActivityArea = { id: number; slug: string; name: string };

// One row of public.search_members()
export type DirectoryEntry = {
  member_id: string;
  first_name: string;
  last_name: string;
  photo_path: string | null;
  city: string | null;
  country: string | null;
  email: string | null;
  phone: string | null;
  mobile: string | null;
  bio: string | null;
  linkedin_url: string | null;
  company_id: string | null;
  company_name: string | null;
  company_city: string | null;
  title: string | null;
  areas: string[];
};
