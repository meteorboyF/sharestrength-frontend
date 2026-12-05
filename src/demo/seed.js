// Seed data for the ShareStrength demo mode.
// Mirrors the shape of the Laravel backend (see backend/database/seeders) so every
// page renders exactly as it would against the real API.

const now = Date.now();
const MIN = 60 * 1000;
const HOUR = 60 * MIN;
const DAY = 24 * HOUR;

export const iso = (msAgo = 0) => new Date(now - msAgo).toISOString();

const avatar = (gender, n) => `https://randomuser.me/api/portraits/${gender}/${n}.jpg`;

export const DEMO_PASSWORD = 'password123';

export const DEMO_ACCOUNTS = [
  { role: 'pwd', label: 'Person with Disability', email: 'user@sharestrength.demo', name: 'Ayesha Rahman' },
  { role: 'helpmate', label: 'HelpMate (Caregiver)', email: 'helper@sharestrength.demo', name: 'Rahim Uddin' },
  { role: 'admin', label: 'Administrator', email: 'admin@sharestrength.demo', name: 'Admin' },
];

const users = [
  {
    id: 1, name: 'Ayesha Rahman', email: 'user@sharestrength.demo', phone: '+880 1711-234567',
    address: 'House 12, Road 5, Dhanmondi, Dhaka', location: 'Dhanmondi, Dhaka',
    bio: 'Software tester and audiobook lover. I use a wheelchair and occasionally need help with errands and appointments.',
    disability_type: 'Mobility impairment (wheelchair user)', profile_photo: avatar('women', 44),
    verification_status: 'verified', is_suspended: false, is_active: true, created_at: iso(240 * DAY),
  },
  {
    id: 2, name: 'Karim Hossain', email: 'karim@sharestrength.demo', phone: '+880 1812-555123',
    address: 'Mirpur 10, Dhaka', location: 'Mirpur, Dhaka',
    bio: 'Retired teacher with low vision. Enjoys radio dramas and morning walks.',
    disability_type: 'Low vision', profile_photo: avatar('men', 71),
    verification_status: 'verified', is_suspended: false, is_active: true, created_at: iso(180 * DAY),
  },
  {
    id: 3, name: 'Tasnim Akter', email: 'tasnim@sharestrength.demo', phone: '+880 1911-777888',
    address: 'Uttara Sector 7, Dhaka', location: 'Uttara, Dhaka',
    bio: 'University student who is hard of hearing. Fluent in Bangla Sign Language.',
    disability_type: 'Hearing impairment', profile_photo: avatar('women', 65),
    verification_status: 'pending', is_suspended: false, is_active: true, created_at: iso(30 * DAY),
  },
  {
    id: 4, name: 'Imran Chowdhury', email: 'imran@sharestrength.demo', phone: '+880 1611-999000',
    address: 'Agrabad, Chattogram', location: 'Chattogram',
    bio: 'Graphic designer recovering from a spinal injury.',
    disability_type: 'Temporary mobility impairment', profile_photo: avatar('men', 32),
    verification_status: 'verified', is_suspended: false, is_active: true, created_at: iso(90 * DAY),
  },
  {
    id: 5, name: 'Nadia Islam', email: 'nadia@sharestrength.demo', phone: '+880 1511-121212',
    address: 'Zindabazar, Sylhet', location: 'Sylhet',
    bio: 'Mother of two, living with multiple sclerosis.',
    disability_type: 'Multiple sclerosis', profile_photo: avatar('women', 12),
    verification_status: 'pending', is_suspended: false, is_active: true, created_at: iso(5 * DAY),
  },
].map(u => ({ ...u, user_id: u.id, password: DEMO_PASSWORD, profile_photo_url: u.profile_photo }));

const helpers = [
  {
    id: 1, name: 'Rahim Uddin', email: 'helper@sharestrength.demo', phone: '+880 1722-345678',
    location: 'Dhanmondi, Dhaka', skills: 'Mobility Support, Driving, Transport & Errands, Physical Assistance',
    bio: 'Certified caregiver with 6 years of experience supporting wheelchair users. Licensed driver with an accessible van.',
    rating: 4.9, completed_jobs: 128, hourly_rate: 22, is_verified: true, profile_photo: avatar('men', 46), created_at: iso(400 * DAY),
  },
  {
    id: 2, name: 'Sarah Ahmed', email: 'sarah@sharestrength.demo', phone: '+880 1833-444555',
    location: 'Gulshan, Dhaka', skills: 'Tech Support, Reading Assistance, Tech & Admin, Companionship',
    bio: 'Assistive-technology trainer. I help set up screen readers, magnifiers and smart-home devices.',
    rating: 4.8, completed_jobs: 76, hourly_rate: 25, is_verified: true, profile_photo: avatar('women', 68), created_at: iso(300 * DAY),
  },
  {
    id: 3, name: 'Michael Chen', email: 'michael@sharestrength.demo', phone: '+880 1944-666777',
    location: 'Banani, Dhaka', skills: 'Physical Assistance, Household Help, Cooking',
    bio: 'Former physiotherapy assistant. Patient, punctual and strong — happy to help around the house.',
    rating: 4.6, completed_jobs: 41, hourly_rate: 20, is_verified: true, profile_photo: avatar('men', 22), created_at: iso(200 * DAY),
  },
  {
    id: 4, name: 'Nusrat Jahan', email: 'nusrat@sharestrength.demo', phone: '+880 1655-888999',
    location: 'Mirpur, Dhaka', skills: 'Companionship, Reading Assistance, Cooking, Housekeeping',
    bio: 'Nursing student who loves reading aloud and cooking healthy meals.',
    rating: 4.7, completed_jobs: 23, hourly_rate: 18, is_verified: true, profile_photo: avatar('women', 33), created_at: iso(120 * DAY),
  },
  {
    id: 5, name: 'David Roy', email: 'david@sharestrength.demo', phone: '+880 1766-000111',
    location: 'Uttara, Dhaka', skills: 'Sign Language, Companionship, Transport & Errands',
    bio: 'CODA (child of deaf adults). Fluent in Bangla & American Sign Language.',
    rating: 5.0, completed_jobs: 12, hourly_rate: 24, is_verified: false, profile_photo: avatar('men', 85), created_at: iso(10 * DAY),
  },
  {
    id: 6, name: 'Fatima Khan', email: 'fatima@sharestrength.demo', phone: '+880 1577-222333',
    location: 'Chattogram', skills: 'Mobility Support, Physical Assistance, Housekeeping',
    bio: 'Home-care aide focused on post-surgery recovery and daily living support.',
    rating: 4.5, completed_jobs: 58, hourly_rate: 19, is_verified: true, profile_photo: avatar('women', 90), created_at: iso(260 * DAY),
  },
].map(h => ({
  ...h, helper_id: h.id, password: DEMO_PASSWORD, is_suspended: false, is_active: true,
  profile_photo_url: h.profile_photo, verification_status: h.is_verified ? 'verified' : 'pending',
}));

const admins = [
  { id: 1, name: 'Platform Admin', email: 'admin@sharestrength.demo', password: DEMO_PASSWORD, profile_photo: avatar('lego', 5), created_at: iso(500 * DAY) },
];

const task = (t) => ({
  location: 'Dhaka', urgency: 'Medium', caregiver_id: null, started_at: null, completed_at: null,
  accumulated_seconds: 0, scheduled_at: iso(-DAY), ...t,
  task_id: t.id, skill_required: t.required_skills?.[0] ?? 'Other Support',
});

const tasks = [
  // --- Ayesha's tasks (PWD demo user) ---
  task({ id: 1, created_by: 1, title: 'Weekly grocery shopping', description: 'Need someone to accompany me to Shwapno and help carry groceries back home. About 2 hours.', location: 'Dhanmondi, Dhaka', budget: 20, urgency: 'Medium', required_skills: ['Transport & Errands'], status: 'open', created_at: iso(5 * HOUR) }),
  task({ id: 2, created_by: 1, title: 'Escort to hospital appointment', description: 'Accompany me to my check-up at Square Hospital and help with the wheelchair and paperwork.', location: 'Panthapath, Dhaka', budget: 22, urgency: 'High', required_skills: ['Mobility Support'], status: 'in_progress', caregiver_id: 1, started_at: iso(38 * MIN), created_at: iso(2 * DAY) }),
  task({ id: 3, created_by: 1, title: 'Set up screen reader on new laptop', description: 'Install and configure NVDA, and teach me the key shortcuts.', location: 'Remote', budget: 25, urgency: 'Low', required_skills: ['Tech & Admin'], status: 'completed', caregiver_id: 2, accumulated_seconds: 2 * 3600 + 15 * 60, completed_at: iso(1 * DAY), created_at: iso(4 * DAY) }),
  task({ id: 4, created_by: 1, title: 'Deep clean apartment', description: 'Help with cleaning the kitchen and re-arranging furniture for better wheelchair access.', location: 'Dhanmondi, Dhaka', budget: 20, urgency: 'Low', required_skills: ['Household Help'], status: 'accepted', caregiver_id: 1, created_at: iso(1 * DAY) }),
  task({ id: 5, created_by: 1, title: 'Physiotherapy exercise support', description: 'Assist with my prescribed daily stretching routine.', location: 'Dhanmondi, Dhaka', budget: 20, required_skills: ['Physical Assistance'], status: 'completed', caregiver_id: 3, accumulated_seconds: 3 * 3600, completed_at: iso(20 * DAY), created_at: iso(22 * DAY) }),
  // --- Other users' open tasks (visible to HelpMates) ---
  task({ id: 6, created_by: 2, title: 'Read the newspaper and letters aloud', description: 'Looking for someone to read my mail and the morning paper twice a week.', location: 'Mirpur, Dhaka', budget: 15, urgency: 'Low', required_skills: ['Companionship'], status: 'open', created_at: iso(3 * HOUR) }),
  task({ id: 7, created_by: 3, title: 'Sign language interpreter for job interview', description: 'Need an interpreter for a 1-hour interview at a tech company on Thursday.', location: 'Gulshan, Dhaka', budget: 30, urgency: 'High', required_skills: ['Other Support'], status: 'open', created_at: iso(9 * HOUR) }),
  task({ id: 8, created_by: 4, title: 'Drive me to physiotherapy sessions', description: 'Three sessions a week for the next month. Accessible vehicle preferred.', location: 'Chattogram', budget: 18, urgency: 'Medium', required_skills: ['Transport & Errands'], status: 'open', created_at: iso(1 * DAY) }),
  task({ id: 9, created_by: 5, title: 'Meal prep for the week', description: 'Help me cook and portion healthy meals on Sunday afternoon.', location: 'Sylhet', budget: 17, urgency: 'Medium', required_skills: ['Household Help'], status: 'open', created_at: iso(2 * DAY) }),
  task({ id: 10, created_by: 2, title: 'Help organising medicine schedule', description: 'Set up a pill organiser and phone reminders for my medication.', location: 'Mirpur, Dhaka', budget: 20, urgency: 'High', required_skills: ['Tech & Admin'], status: 'requested', caregiver_id: 1, created_at: iso(6 * HOUR) }),
  task({ id: 11, created_by: 3, title: 'Accompany to university convocation', description: 'Need a companion to help navigate the venue.', location: 'Uttara, Dhaka', budget: 20, required_skills: ['Companionship'], status: 'open', created_at: iso(12 * HOUR) }),
  // --- Historic tasks for payment history / insights ---
  ...[
    [12, 'Bank visit assistance', 1, 150, 2, 22],
    [13, 'Pharmacy & errands run', 1, 120, 1.5, 22],
    [14, 'Smartphone accessibility setup', 2, 95, 2, 25],
    [15, 'Moving furniture', 3, 70, 3, 20],
    [16, 'Airport drop-off', 1, 45, 2.5, 22],
    [17, 'Reading session', 4, 60, 2, 18],
    [18, 'Grocery shopping', 1, 25, 2, 22],
  ].map(([id, title, helperId, daysAgo, hours, rate]) => task({
    id, created_by: 1, title, description: `${title} — completed through ShareStrength.`, budget: rate,
    required_skills: ['Other Support'], status: 'completed', caregiver_id: helperId,
    accumulated_seconds: hours * 3600, completed_at: iso(daysAgo * DAY), created_at: iso((daysAgo + 1) * DAY),
  })),
];

const applications = [
  { id: 1, task_id: 1, applicant_id: 2, applicant_type: 'helper', status: 'pending', created_at: iso(4 * HOUR) },
  { id: 2, task_id: 1, applicant_id: 3, applicant_type: 'helper', status: 'pending', created_at: iso(3 * HOUR) },
  { id: 3, task_id: 1, applicant_id: 4, applicant_type: 'helper', status: 'pending', created_at: iso(1 * HOUR) },
  { id: 4, task_id: 2, applicant_id: 1, applicant_type: 'helper', status: 'accepted', created_at: iso(2 * DAY) },
  { id: 5, task_id: 4, applicant_id: 1, applicant_type: 'helper', status: 'accepted', created_at: iso(1 * DAY) },
  { id: 6, task_id: 7, applicant_id: 1, applicant_type: 'helper', status: 'pending', created_at: iso(8 * HOUR) },
  { id: 7, task_id: 3, applicant_id: 2, applicant_type: 'helper', status: 'accepted', created_at: iso(4 * DAY) },
];

const payment = (id, taskId, payerId, payeeId, hours, rate, status, daysAgo) => ({
  id, task_id: taskId, payer_id: payerId, payee_id: payeeId, hours_worked: hours, hourly_rate: rate,
  amount: Math.round(hours * rate * 100) / 100, status,
  paid_at: status === 'paid' ? iso(daysAgo * DAY - 2 * HOUR) : null, created_at: iso(daysAgo * DAY),
});

const payments = [
  payment(1, 3, 1, 2, 2.5, 25, 'pending', 1),
  payment(2, 5, 1, 3, 3, 20, 'paid', 20),
  payment(3, 12, 1, 1, 2, 22, 'paid', 150),
  payment(4, 13, 1, 1, 1.5, 22, 'paid', 120),
  payment(5, 14, 1, 2, 2, 25, 'paid', 95),
  payment(6, 15, 1, 3, 3, 20, 'paid', 70),
  payment(7, 16, 1, 1, 2.5, 22, 'paid', 45),
  payment(8, 17, 1, 4, 2, 18, 'paid', 60),
  payment(9, 18, 1, 1, 2, 22, 'paid', 25),
];

const reviews = [
  { id: 1, task_id: 5, reviewer_id: 1, reviewee_id: 3, rating: 5, comment: 'Michael was patient and very professional. Highly recommend!', created_at: iso(19 * DAY) },
  { id: 2, task_id: 12, reviewer_id: 1, reviewee_id: 1, rating: 5, comment: 'Rahim made the bank visit stress-free. Always on time.', created_at: iso(149 * DAY) },
  { id: 3, task_id: 14, reviewer_id: 1, reviewee_id: 2, rating: 4, comment: 'Great tech knowledge, explained everything clearly.', created_at: iso(94 * DAY) },
  { id: 4, task_id: 16, reviewer_id: 1, reviewee_id: 1, rating: 5, comment: 'Smooth airport trip, handled my wheelchair with care.', created_at: iso(44 * DAY) },
  { id: 5, task_id: 17, reviewer_id: 1, reviewee_id: 4, rating: 2, comment: 'Arrived late, but the reading session itself was fine.', created_at: iso(59 * DAY) },
];

const trusted_contacts = [
  { id: 1, user_id: 1, contact_name: 'Farhan Rahman', contact_phone: '+880 1711-000111', contact_email: 'farhan@example.com', relation: 'Brother', is_primary: true, status: 'verified', created_at: iso(200 * DAY) },
  { id: 2, user_id: 1, contact_name: 'Dr. Laila Haque', contact_phone: '+880 1811-222333', contact_email: 'dr.laila@example.com', relation: 'Physician', is_primary: false, status: 'verified', created_at: iso(150 * DAY) },
];

const conversations = [
  { id: 1, user_one_id: 1, user_one_type: 'user', user_two_id: 1, user_two_type: 'helper', task_id: 2, last_message_at: iso(35 * MIN), created_at: iso(2 * DAY) },
  { id: 2, user_one_id: 1, user_one_type: 'user', user_two_id: 2, user_two_type: 'helper', task_id: 3, last_message_at: iso(1 * DAY), created_at: iso(4 * DAY) },
  { id: 3, user_one_id: 2, user_one_type: 'user', user_two_id: 1, user_two_type: 'helper', task_id: 10, last_message_at: iso(5 * HOUR), created_at: iso(6 * HOUR) },
];

const msg = (id, conversation_id, fromType, fromId, toType, toId, content, msAgo, read = true) => ({
  id, conversation_id, sender_type: fromType, sender_id: fromId, receiver_type: toType, receiver_id: toId,
  content, is_read: read, read_at: read ? iso(msAgo - MIN) : null, created_at: iso(msAgo),
});

const messages = [
  msg(1, 1, 'user', 1, 'helper', 1, 'Hi Rahim! Are you still available for my hospital appointment today?', 3 * HOUR),
  msg(2, 1, 'helper', 1, 'user', 1, 'Yes, absolutely. I will pick you up at 10:30 with the accessible van.', 2.8 * HOUR),
  msg(3, 1, 'user', 1, 'helper', 1, 'Perfect, thank you! Please bring the ramp — the building lift is under maintenance.', 2.7 * HOUR),
  msg(4, 1, 'helper', 1, 'user', 1, 'Noted 👍 Ramp is already in the van. See you soon!', 2.6 * HOUR),
  msg(5, 1, 'helper', 1, 'user', 1, 'We have arrived at the hospital. Starting the timer now.', 38 * MIN, false),
  msg(6, 2, 'helper', 2, 'user', 1, 'NVDA is all set up. I left a cheat-sheet of shortcuts on your desktop.', 1.1 * DAY),
  msg(7, 2, 'user', 1, 'helper', 2, 'Thank you so much Sarah, this is life-changing!', 1 * DAY),
  msg(8, 3, 'user', 2, 'helper', 1, 'Hello Rahim, I sent you a direct request to help with my medicine schedule. Can you help?', 5 * HOUR, false),
];

const products = [
  ['Eye-Tracking Smart Hub', 'Control your smart home and computer using only your eyes. Perfect for individuals with limited mobility.', 450, 'VisionTech', 'tech', 'https://images.unsplash.com/photo-1550751827-4bd374c3f58b?q=80&w=800&auto=format&fit=crop', 12],
  ['Braille Display Pro', 'Refreshable braille display with 40 cells and seamless Bluetooth connectivity.', 2100, 'DotSystems', 'vision', 'https://images.unsplash.com/photo-1516321497487-e288fb19713f?q=80&w=800&auto=format&fit=crop', 2],
  ['Voice Door Opener', 'Voice-activated door opener system compatible with Alexa and Google Home.', 180, 'HomeSense', 'smart home', 'https://images.unsplash.com/photo-1558002038-1055907df827?q=80&w=800&auto=format&fit=crop', 15],
  ['Adaptive Gaming Mouse', 'Fully customizable gaming controller with large buttons and switch inputs.', 95, 'LogiCare', 'tech', 'https://images.unsplash.com/photo-1615663245857-ac93bb7c39e7?q=80&w=800&auto=format&fit=crop', 20],
  ['Haptic Alarm Clock', 'Vibrating alarm clock with bed shaker attachment for deep sleepers or hard of hearing.', 65, 'SilentAlert', 'hearing', 'https://images.unsplash.com/photo-1563991655280-cb95c90ca2fb?q=80&w=800&auto=format&fit=crop', 5],
  ['AI Text-to-Speech Glasses', 'Wearable glasses that read text aloud from books, signs, and screens instantly.', 3200, 'OrCam', 'vision', 'https://images.unsplash.com/photo-1591076482161-42ce6da69f67?q=80&w=800&auto=format&fit=crop', 4],
  ['Lightweight Folding Wheelchair', 'Ultra-light aluminium frame with breathable seat, anti-tip wheels and adjustable armrests.', 520, 'MobilityPlus', 'mobility', '/products/wheelchair.jpg', 7],
  ['Smart Walking Stick', 'Obstacle-detection sensors, LED lights for night visibility and an emergency SOS button.', 120, 'MobilityPlus', 'mobility', '/products/stick.jpg', 8],
  ['Rechargeable Hearing Aid', 'Digital hearing aid with noise cancellation and Bluetooth streaming from your phone.', 899, 'AudioLife', 'hearing', '/products/hearing-aid.jpg', 15],
  ['Rollator Walker with Seat', 'Four-wheel rollator with hand brakes, padded seat and storage basket.', 140, 'StepSafe', 'mobility', '/products/walker.webp', 10],
  ['Noise Cancelling Headphones', 'Premium noise cancelling headphones to help with sensory overload.', 250, 'Sony', 'hearing', 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?q=80&w=800&auto=format&fit=crop', 10],
].map(([name, description, price, vendor, category, image_url, stock_quantity], i) => ({
  id: i + 1, product_id: i + 1, name, description, price, vendor, category, image_url, stock_quantity,
}));

const resources = [
  { id: 1, title: 'Bangla Sign Language: The Basics', description: 'Learn greetings, the alphabet and everyday phrases in Bangla Sign Language. Great for families and HelpMates.', category: 'video', url: '/resources/sign-language-basics.mp4', file_type: 'video/mp4', file_size: '10.5 MB', is_featured: true, created_at: iso(60 * DAY) },
  { id: 2, title: 'Sign Language: Common Phrases', description: 'A follow-up lesson covering requests for help, directions and emergency phrases.', category: 'video', url: '/resources/sign-language-phrases.mp4', file_type: 'video/mp4', file_size: '9.0 MB', is_featured: false, created_at: iso(55 * DAY) },
  { id: 3, title: 'Audiobook: Classic Short Stories', description: 'A narrated public-domain audiobook — perfect for listeners with visual impairments.', category: 'audio', url: '/resources/audiobook-sample.mp3', file_type: 'audio/mpeg', file_size: '3.1 MB', is_featured: true, created_at: iso(40 * DAY) },
  { id: 4, title: 'Using Text-to-Speech on Any Website', description: 'Step-by-step guide to enabling text-to-speech in your browser and on ShareStrength.', category: 'tutorial', url: '/img/text-to-speech.png', file_type: 'image/png', file_size: '10 KB', is_featured: false, created_at: iso(35 * DAY) },
  { id: 5, title: 'Screen Reader Quick Start', description: 'Visual reference for screen-reader shortcuts and navigation tips.', category: 'tutorial', url: '/img/screen.png', file_type: 'image/png', file_size: '12 KB', is_featured: false, created_at: iso(20 * DAY) },
  { id: 6, title: 'How to Post Your First Task', description: 'A quick visual walkthrough of posting a task and hiring a verified HelpMate.', category: 'tutorial', url: '/img/posttask.png', file_type: 'image/png', file_size: '17 KB', is_featured: false, created_at: iso(10 * DAY) },
];

const monthsBack = (n) => { const d = new Date(now); d.setDate(15); d.setMonth(d.getMonth() - n); return d.toISOString(); };

const donations = [
  ...[11, 10, 9, 8, 7, 6, 5, 4, 3, 2, 1, 0].flatMap((m, i) => [
    { id: i * 2 + 1, donor_name: 'Anonymous', amount: 900 + ((i * 377) % 800), created_at: monthsBack(m) },
    { id: i * 2 + 2, donor_name: 'Community Fund', amount: 500 + ((i * 211) % 600), created_at: monthsBack(m) },
  ]),
];

const expenses = [
  ...[11, 10, 9, 8, 7, 6, 5, 4, 3, 2, 1, 0].map((m, i) => ({
    id: i + 1, category: ['Wheelchair Grant', 'Medical Support', 'Assistive Devices', 'HelpMate Training'][i % 4],
    recipient: ['Family in Rangpur', 'Dhaka Medical Patient', 'Sylhet Blind School', 'HelpMate Cohort'][i % 4],
    amount: 700 + ((i * 263) % 700), date: monthsBack(m),
  })),
];

const notifications = [
  { id: 1, owner_type: 'user', owner_id: 1, title: 'New applicant', body: 'Nusrat Jahan applied to “Weekly grocery shopping”.', link: '/dashboard', is_read: false, created_at: iso(1 * HOUR) },
  { id: 2, owner_type: 'user', owner_id: 1, title: 'Task started', body: 'Rahim Uddin started “Escort to hospital appointment”.', link: '/dashboard', is_read: false, created_at: iso(38 * MIN) },
  { id: 3, owner_type: 'user', owner_id: 1, title: 'Payment due', body: 'Sarah Ahmed completed “Set up screen reader on new laptop”. Please confirm payment.', link: '/dashboard', is_read: true, created_at: iso(1 * DAY) },
  { id: 4, owner_type: 'helper', owner_id: 1, title: 'Direct hire request', body: 'Karim Hossain wants to hire you for “Help organising medicine schedule”.', link: '/helper-dashboard', is_read: false, created_at: iso(6 * HOUR) },
  { id: 5, owner_type: 'helper', owner_id: 1, title: 'New review ⭐⭐⭐⭐⭐', body: 'Ayesha Rahman left you a 5-star review.', link: '/my-earnings', is_read: true, created_at: iso(44 * DAY) },
];

export function createSeed() {
  return structuredClone({
    users, helpers, admins, tasks, applications, payments, reviews, trusted_contacts,
    conversations, messages, products, orders: [], resources, donations, expenses, notifications,
    sos_alerts: [],
  });
}
