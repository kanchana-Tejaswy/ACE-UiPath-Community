export interface AchievementItem {
  id: string;
  title: string;
  awardingOrganization: string;
  scope: 'Institutional Achievement' | 'Community Contribution';
  description: string;
  croppedImageUrl: string;
  originalImageUrl: string;
  recipientLabel: string;
}

const STORAGE_BASE = 'https://ghspsvybzjamapdnjctj.supabase.co/storage/v1/object/public/leadership-media/achievements';

export const ACHIEVEMENTS_RECOGNITIONS: AchievementItem[] = [
  {
    id: 'ach_hackabot_plaque',
    title: 'Hack-a-bot! Contribution Recognition',
    awardingOrganization: 'UiPath Community',
    scope: 'Community Contribution',
    recipientLabel: 'ACE UiPath Community',
    description: 'Recognition plaque inscribed: "Thank you for contributing to the success of Hack-a-bot!"',
    croppedImageUrl: `${STORAGE_BASE}/cropped/hack-a-bot-plaque.jpg`,
    originalImageUrl: `${STORAGE_BASE}/originals/source-1-ict-and-hackabot.jpg`
  },
  {
    id: 'ach_ict_academy_2023',
    title: 'Most Engaged Institutions of the Year 2023',
    awardingOrganization: 'ICT Academy',
    scope: 'Institutional Achievement',
    recipientLabel: 'ACE Engineering College, Ghatkesar',
    description: 'Trophy presented to ACE Engineering College, Ghatkesar in recognition of institutional engagement in 2023.',
    croppedImageUrl: `${STORAGE_BASE}/cropped/ict-academy-2023.jpg`,
    originalImageUrl: `${STORAGE_BASE}/originals/source-1-ict-and-hackabot.jpg`
  },
  {
    id: 'ach_skillathon_2024',
    title: 'Automation Explorer Skill-A-Thon 2024 — Certificate of Recognition',
    awardingOrganization: 'UiPath Academic Alliance & ICT Academy',
    scope: 'Institutional Achievement',
    recipientLabel: 'ACE Engineering College, Hyderabad',
    description: 'Certificate of Recognition awarded for 200 students completion in Skill-A-Thon 2024 during Feb 2024 to May 2024.',
    croppedImageUrl: `${STORAGE_BASE}/cropped/uipath-skillathon-2024.jpg`,
    originalImageUrl: `${STORAGE_BASE}/originals/source-2-skillathon-2024.jpg`
  },
  {
    id: 'ach_honeywell_coe_2022',
    title: 'Center of Excellence for Women Empowerment — Certificate of Membership',
    awardingOrganization: 'Honeywell & ICT Academy',
    scope: 'Institutional Achievement',
    recipientLabel: 'ACE Engineering College, Medchal, Telangana',
    description: 'Certifies ACE Engineering College as a Center of Excellence for Women Empowerment to train women students on Advanced IT Skills under the Honeywell Student Empowerment Program (14 November 2022).',
    croppedImageUrl: `${STORAGE_BASE}/cropped/honeywell-coe-membership.jpg`,
    originalImageUrl: `${STORAGE_BASE}/originals/source-3-honeywell-coe.jpg`
  },
  {
    id: 'ach_uipath_academic_alliance',
    title: 'UiPath Academic Alliance Educational Alliance Recognition',
    awardingOrganization: 'UiPath Academic Alliance',
    scope: 'Institutional Achievement',
    recipientLabel: 'ACE Engineering College, Ghatkesar, Hyderabad',
    description: 'Recognizes UiPath’s educational alliance with ACE Engineering College, Ghatkesar, Hyderabad, India for collaboration on growing the Robotic Process Automation (RPA) knowledge ecosystem.',
    croppedImageUrl: `${STORAGE_BASE}/cropped/uipath-academic-alliance.jpg`,
    originalImageUrl: `${STORAGE_BASE}/originals/source-4-uipath-alliance.jpg`
  }
];
