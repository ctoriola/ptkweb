// All the words on the site that are repeated or structured: company details,
// services, sectors and the exposure-check questions. Edit here, then rebuild.

export const site = {
  url: 'https://primetekssc.ng/',
  name: 'PrimeTEK Safety & Security Consultants Ltd',
  short: 'PrimeTEK SSC',
  phone: '+234 (0) 806 840 0087',
  tel: '+2348068400087',
  email: 'info@primetekssc.ng',
  city: 'Abuja, Nigeria',
  since: 2012,
  // Paste a form endpoint here (Formspree, Make/n8n webhook, your own PHP…) and
  // the contact form posts JSON to it. While it is empty the form opens the
  // visitor's email app and also shows the message for copying.
  // If you set it, also add its origin to connect-src in .htaccess, _headers and vercel.json.
  formEndpoint: '',
};

// The company's own line: "Security is a system, not a single solution."
export const pillars = [
  { id: 'intelligence', name: 'Intelligence', verb: 'informs', photo: 'control-room', pos: '55% 60%',
    text: 'Threat understanding sits at the centre of every plan. We find out what you face before we recommend anything.' },
  { id: 'protection', name: 'Protection', verb: 'secures', photo: 'patrol', pos: '36% 40%',
    text: 'People, facilities and high-value assets, protected by measures that fit how you actually operate.' },
  { id: 'technology', name: 'Technology', verb: 'enables', photo: 'analyst', pos: '38% 50%',
    text: 'Surveillance, access control and cyber defence that give your people better sight and a faster response.' },
  { id: 'training', name: 'Training', verb: 'prepares', photo: 'silhouettes', pos: '40% 60%',
    text: 'Drills, simulation and emergency planning, so your team has done it before the day it matters.' },
  { id: 'innovation', name: 'Innovation', verb: 'advances', photo: 'optics', pos: '50% 40%',
    text: 'Research and defence technology, including unmanned systems and indigenous manufacturing.' },
];

export const steps = [
  ['Assess', 'We identify threats, vulnerabilities and areas of exposure.'],
  ['Advise', 'You get strategic guidance and practical recommendations.'],
  ['Design', 'We develop one framework for people, technology and process.'],
  ['Deploy', 'We support the rollout of systems, equipment and protective measures.'],
  ['Train', 'Your people build the knowledge, skills and preparedness to run it.'],
  ['Respond', 'You are ready for incidents, emergencies and changing threats.'],
  ['Evolve', 'We adapt the plan as your environment changes.'],
];

export const services = [
  {
    slug: 'strategic-security-advisory', name: 'Strategic Security Advisory', pillar: 'intelligence', photo: 'briefing', pos: '60% 40%',
    short: 'Guidance for leaders making security decisions under uncertainty.',
    lead: 'We help organisations identify risk, prioritise action and make better security decisions in uncertain, high-stakes environments.',
    when: ['You are entering a new state, site or market and need to know what you are walking into', 'The board is asking whether current security spending is going to the right places', 'You have had an incident and need a plan, not a reaction', 'Several vendors have quoted and nobody independent has checked the need'],
    scope: [
      ['Threat and vulnerability picture', 'What could happen, how likely it is, and what it would cost you.'],
      ['Risk prioritisation', 'A ranked list, so effort and money go to the exposures that matter first.'],
      ['Facility and infrastructure review', 'How your buildings, perimeters and access points hold up today.'],
      ['Response and continuity planning', 'Who does what when something goes wrong, and how work carries on.'],
      ['Executive and asset protection guidance', 'Proportionate measures for the people and property most at risk.'],
      ['Technology and capability alignment', 'Which systems to keep, fix, buy or drop.'],
    ],
    outputs: ['A written threat and risk picture', 'A prioritised action plan', 'A briefing for your leadership'],
    faq: [
      ['What does an advisory engagement include?', 'We review your threat profile, operational context, vulnerabilities and current controls, then give clear recommendations matched to your exposure and objectives.'],
      ['Do you help carry the plan out as well?', 'Yes. We can support both planning and execution, turning assessment findings into practical measures on the ground.'],
      ['Can you work in high-risk environments?', 'Yes. Our approach is designed for complex threat environments where planning and operational discipline are essential.'],
    ],
    related: ['threat-risk-assessment', 'intelligence-counterintelligence'],
  },
  {
    slug: 'threat-risk-assessment', name: 'Threat & Risk Assessment', pillar: 'intelligence', photo: 'patrol', pos: '35% 40%',
    short: 'Find the vulnerabilities first, and rank what to fix.',
    lead: 'A structured look at your people, sites and operations that identifies vulnerabilities and puts practical protection measures in order.',
    when: ['It has been more than a year since anyone reviewed your security', 'You are opening, moving or expanding a site', 'An insurer, donor, regulator or client wants evidence of your risk controls', 'The threat around you has changed'],
    scope: [
      ['Threat identification', 'Who or what could harm you: crime, insiders, unrest, cyber, natural hazards.'],
      ['Site and process walk-through', 'Perimeter, entry, storage, cash, data and out-of-hours routines.'],
      ['Vulnerability analysis', 'Where a threat could get through the controls you have now.'],
      ['Impact and likelihood rating', 'A consistent scale, so different risks can be compared fairly.'],
      ['Control recommendations', 'Quick fixes, planned improvements and longer-term investment.'],
      ['Review schedule', 'When to look again, and what should trigger an early review.'],
    ],
    outputs: ['A risk register you can maintain', 'Findings with photographs and locations', 'Recommendations in priority order'],
    faq: [
      ['How often should we reassess?', 'At least once a year, and sooner after an incident, a move, a major change in staff or a shift in the local threat.'],
      ['Will it disrupt our operations?', 'We plan the visit around your working day. Some checks are more useful when things run normally.'],
      ['Who sees the findings?', 'Only the people you name. An assessment lists your weak points, so agree the circulation list before we start.'],
    ],
    related: ['strategic-security-advisory', 'physical-infrastructure-protection'],
  },
  {
    slug: 'intelligence-counterintelligence', name: 'Intelligence & Counterintelligence', pillar: 'intelligence', photo: 'analyst', pos: '30% 50%',
    short: 'Discreet analysis that improves awareness and decisions.',
    lead: 'Intelligence analysis, counterintelligence and threat assessment, handled discreetly, for national agencies, institutions and organisations with something to protect.',
    when: ['Decisions are being made on rumour or on a single source', 'You suspect information is leaving the organisation', 'You operate where the situation can change in a day', 'You need to understand a pattern of incidents, not just count them'],
    scope: [
      ['Threat monitoring and analysis', 'Relevant information collected lawfully, assessed and explained.'],
      ['Situational reporting', 'What is happening near your people and operations, and what it means.'],
      ['Insider risk', 'Reducing the chance that access or trust is misused.'],
      ['Information protection', 'How sensitive material is shared, stored and discussed.'],
      ['Incident pattern analysis', 'Linking events to find cause, method and likely next steps.'],
      ['Decision support', 'Clear judgements with stated confidence, ready for leadership.'],
    ],
    outputs: ['Assessments with a stated level of confidence', 'Reporting at a rhythm you choose', 'Counterintelligence recommendations'],
    faq: [
      ['Is this only for government?', 'No. National agencies are one audience. Companies, institutions and critical service operators also need reliable threat understanding.'],
      ['How do you handle sensitive information?', 'We agree handling, storage and circulation with you before work begins. Please do not send sensitive details through the website form.'],
      ['Do you work within the law?', 'Yes. We collect and analyse information lawfully, and we decline work that asks for anything else.'],
    ],
    related: ['strategic-security-advisory', 'surveillance-smart-security'],
  },
  {
    slug: 'protective-security', name: 'Protective Security', pillar: 'protection', photo: 'lookout', pos: '62% 50%',
    short: 'Executive, VIP and event protection built around the principal.',
    lead: 'Executive protection, VIP security and tailored protective solutions for individuals, organisations, facilities and high-value assets.',
    when: ['A role, dispute or public profile has raised someone’s risk', 'Executives, guests or investors are travelling to unfamiliar places', 'You are hosting an event with prominent guests', 'High-value goods or documents need to move safely'],
    scope: [
      ['Principal risk profile', 'What the person does, where they go and who might target them.'],
      ['Journey planning', 'Routes, timings, alternatives and safe places along the way.'],
      ['Advance work', 'Venues, hotels and offices checked before arrival.'],
      ['Close protection planning', 'The right level of cover for the risk, without needless display.'],
      ['Home and office security', 'The two places where routine makes people easiest to find.'],
      ['Event security', 'Access, crowd movement, medical cover and evacuation.'],
    ],
    outputs: ['A protection plan matched to the risk', 'Journey and venue briefings', 'Clear contacts and escalation steps'],
    faq: [
      ['Does protection have to be visible?', 'No. Sometimes presence deters, and sometimes it draws attention. We match the approach to the risk and to the principal.'],
      ['Can you cover a single trip or event?', 'Yes. Tell us the dates, places and people involved. More notice means better advance work.'],
      ['Do you advise families as well?', 'Yes. Home, school and travel routines are often part of the same risk.'],
    ],
    related: ['threat-risk-assessment', 'training-simulation'],
  },
  {
    slug: 'physical-infrastructure-protection', name: 'Physical & Infrastructure Protection', pillar: 'protection', photo: 'monitors', pos: '50% 50%',
    short: 'Perimeters, access and barriers for sites that cannot stop.',
    lead: 'Secure perimeter design, access control, barriers and protective systems, built around the importance and operating needs of each site.',
    when: ['You run a site whose failure would affect many other people', 'Your fence, gates and guards were added at different times by different people', 'You cannot say with certainty who is on site right now', 'Theft, vandalism or intrusion keeps coming back'],
    scope: [
      ['Perimeter design', 'Layers that deter, detect and delay, in that order.'],
      ['Access control', 'Staff, visitors, contractors and vehicles, day and night.'],
      ['Barriers and hardening', 'Gates, doors, glazing, lighting and vehicle barriers.'],
      ['Guard force planning', 'Posts, patrols, instructions and supervision that make sense.'],
      ['Criticality review', 'Which assets everything else depends on, and what backs them up.'],
      ['Integration', 'Barriers, cameras, alarms and people working as one system.'],
    ],
    outputs: ['A protection design for the site', 'Specifications a contractor can price', 'Operating procedures for guards and staff'],
    faq: [
      ['Can you work with what we already have?', 'Yes. Most sites have useful parts that were never joined up. We start there before recommending anything new.'],
      ['Which kinds of sites do you cover?', 'Critical infrastructure, government facilities, corporate premises, schools, worship centres and other high-value facilities.'],
      ['Do you supervise installation?', 'We can support deployment, checking that what is installed matches the design and that your people can run it.'],
    ],
    related: ['surveillance-smart-security', 'threat-risk-assessment'],
  },
  {
    slug: 'surveillance-smart-security', name: 'Surveillance & Smart Security', pillar: 'technology', photo: 'control-room', pos: '55% 60%',
    short: 'See more, sooner, and act on it.',
    lead: 'Surveillance, reconnaissance and connected security systems that improve visibility, response speed and evidence-led awareness.',
    when: ['You have cameras, but only look at them after something has happened', 'Alarms go off so often that people ignore them', 'Sites are spread out and nobody has a single view', 'You need footage and records that stand up later'],
    scope: [
      ['Coverage design', 'Cameras and sensors placed for the threats you face, not for the brochure.'],
      ['Control room planning', 'Layout, staffing, procedures and what to do on each alert.'],
      ['Smart security environments', 'Access, alarms, video and lighting that respond to each other.'],
      ['Remote and wide-area monitoring', 'Options for long perimeters and hard-to-reach places.'],
      ['Power and connectivity', 'Systems that keep working through outages.'],
      ['Evidence and retention', 'Footage kept securely, for the right time, by the right people.'],
    ],
    outputs: ['A surveillance and sensor design', 'Alert and response procedures', 'A handover your operators can use'],
    faq: [
      ['Will it work during power cuts?', 'It has to. Backup power and communications are part of the design from the start.'],
      ['Do we have to replace our cameras?', 'Not always. We check what you have first. Better placement or active monitoring often makes the biggest difference.'],
      ['What about privacy?', 'CCTV captures personal data, so the Nigeria Data Protection Act applies. We plan signage, access and retention along with the cameras.'],
    ],
    related: ['physical-infrastructure-protection', 'cybersecurity-digital-defence'],
  },
  {
    slug: 'cybersecurity-digital-defence', name: 'Cybersecurity & Digital Defence', pillar: 'technology', photo: 'keyboard', pos: '60% 40%',
    short: 'Protect the systems and information your work depends on.',
    lead: 'Cyber-physical defence that strengthens your digital security posture, identifies vulnerabilities and protects critical information and systems.',
    when: ['Staff have been caught by phishing or payment fraud', 'You have never tested restoring from a backup', 'Doors, cameras or machinery are connected to your office network', 'A client or regulator has asked about your data protection'],
    scope: [
      ['Security posture review', 'Accounts, devices, networks, cloud services and suppliers.'],
      ['Vulnerability identification', 'Weaknesses found, explained in plain language and ranked.'],
      ['Access and identity', 'Strong login, sensible permissions and a clean exit when people leave.'],
      ['Cyber-physical protection', 'Keeping cameras, access control and industrial systems out of reach.'],
      ['Data integrity and backup', 'Copies you have actually restored from.'],
      ['Incident readiness', 'What to do in the first hour, and who to call.'],
    ],
    outputs: ['A ranked list of weaknesses and fixes', 'An access and backup plan', 'A first-hour incident checklist'],
    faq: [
      ['We are small. Is this for us?', 'Yes. Smaller organisations are often targeted because the basics are missing, and the basics are affordable.'],
      ['We think we have been breached. What now?', 'Disconnect affected machines from the network but leave them switched on, change important passwords from a clean device, and call us.'],
      ['Does this cover data protection law?', 'We help with the security measures the Nigeria Data Protection Act expects. For legal advice, use a lawyer or a licensed compliance organisation.'],
    ],
    related: ['surveillance-smart-security', 'emergency-disaster-response'],
  },
  {
    slug: 'training-simulation', name: 'Training & Simulation', pillar: 'training', photo: 'operator', pos: '50% 35%',
    short: 'Practise under pressure before it is real.',
    lead: 'Practical training and simulation that build the skills, knowledge and readiness people need in real situations.',
    when: ['You have procedures that nobody has ever practised', 'New guards, drivers or managers have started', 'Staff work in or travel to higher-risk areas', 'A recent incident showed hesitation or confusion'],
    scope: [
      ['Security awareness', 'What every member of staff should notice, report and avoid.'],
      ['Guard and officer training', 'Observation, access control, communication and proportionate response.'],
      ['Scenario simulation', 'Realistic exercises that test decisions as well as drills.'],
      ['Leadership exercises', 'Tabletop sessions where managers work through a crisis.'],
      ['Travel and field safety', 'Preparation for people who work away from base.'],
      ['Readiness review', 'An honest account of what went well and what to repeat.'],
    ],
    outputs: ['A programme matched to your roles', 'Exercises run where your people work', 'A readiness report with next steps'],
    faq: [
      ['Who is the training for?', 'Security teams, managers, drivers, front-desk staff and general staff. Content changes with the role.'],
      ['Can you train at our site?', 'Yes, and it usually works better. People remember what they practised in the place they work.'],
      ['How often should we repeat it?', 'Once a year is a sensible minimum, with shorter refreshers for people in security roles.'],
    ],
    related: ['emergency-disaster-response', 'protective-security'],
  },
  {
    slug: 'emergency-disaster-response', name: 'Emergency & Disaster Response', pillar: 'training', photo: 'silhouettes', pos: '50% 60%',
    short: 'Plans, roles and drills for the worst day.',
    lead: 'Disaster response, humanitarian support and emergency preparedness that strengthen an organisation’s ability to absorb a shock and recover.',
    when: ['Your emergency plan is a document nobody can find', 'You are responsible for the safety of large groups of people', 'Flood, fire, unrest or evacuation is a realistic prospect', 'You deliver aid or services in fragile places'],
    scope: [
      ['Emergency planning', 'Short, usable plans for the events you are most likely to face.'],
      ['Roles and call trees', 'Who decides, who calls, who stands in when they are away.'],
      ['Evacuation and shelter', 'Routes, muster points and people who need extra help.'],
      ['Drills and exercises', 'Practice that finds problems while they are still cheap.'],
      ['Humanitarian support', 'Security planning for relief work and the people who deliver it.'],
      ['Recovery', 'Getting people, premises and operations working again.'],
    ],
    outputs: ['Emergency plans people can follow', 'A tested contact and escalation chain', 'A drill schedule and review notes'],
    faq: [
      ['Is this an emergency line?', 'No. If life is in danger, call 112, Nigeria’s emergency number. We help you prepare beforehand and recover afterwards.'],
      ['Where should we start?', 'With people. Know who is on site, how to reach them and where they should go.'],
      ['Do you work with schools and worship centres?', 'Yes. Both bring many people together at predictable times, so planning and drills matter.'],
    ],
    related: ['training-simulation', 'strategic-security-advisory'],
  },
  {
    slug: 'defence-technology-support', name: 'Defence Technology Support', pillar: 'innovation', photo: 'optics', pos: '50% 40%',
    short: 'Equipment and systems aligned to the mission.',
    lead: 'Procurement, deployment and operational support for defence and security equipment, with access to the wider PrimeTEK group.',
    when: ['You need equipment specified by need, not by catalogue', 'Existing equipment is idle for lack of training, parts or support', 'You are considering unmanned or surveillance platforms', 'You want indigenous capability in the solution'],
    scope: [
      ['Requirement definition', 'Mission, users, terrain, climate and support, agreed first.'],
      ['Procurement support', 'Specifications, comparison and evaluation of options.'],
      ['Deployment', 'Delivery, commissioning and acceptance checks.'],
      ['Operator training', 'People ready to use and care for the equipment.'],
      ['Unmanned systems and mobility', 'Specialised platforms through PrimeTEK Multi Biz Solutions.'],
      ['Sustainment', 'Maintenance, spares and planned replacement.'],
    ],
    outputs: ['A clear statement of requirement', 'An options comparison', 'A deployment and support plan'],
    faq: [
      ['Who can you supply?', 'Regulated equipment goes only to lawful, authorised users with the required approvals in place, such as an End User Certificate.'],
      ['How does PrimeTEK Multi Biz Solutions fit in?', 'It extends our consulting into specialised technologies, equipment, mobility, unmanned systems and indigenous manufacturing.'],
      ['Can you support equipment we already own?', 'Tell us what you have. Training, maintenance planning and integration are often better value than replacement.'],
    ],
    related: ['surveillance-smart-security', 'training-simulation'],
  },
];

const S = Object.fromEntries(services.map((s) => [s.slug, s]));
export const service = (slug) => S[slug] ?? (() => { throw new Error('Unknown service: ' + slug); })();

export const sectors = [
  { id: 'government', name: 'Government & public sector', text: 'Public buildings, officials and records that have to stay open to citizens and closed to everyone else.', risks: ['Unauthorised access to offices and records', 'Threats to officials and events', 'Attacks on public-facing systems'], services: ['strategic-security-advisory', 'threat-risk-assessment', 'cybersecurity-digital-defence'] },
  { id: 'military', name: 'Military & defence', text: 'Doctrine-aligned support across planning, technology, training and sustainment.', risks: ['Asymmetric and fast-changing threats', 'Gaps between equipment and training', 'Exposure of sensitive information'], services: ['defence-technology-support', 'intelligence-counterintelligence', 'training-simulation'] },
  { id: 'law-enforcement', name: 'Law enforcement', text: 'Better information, better equipment and better-prepared officers.', risks: ['Decisions made without a full picture', 'Officer safety in the field', 'Evidence that is lost or challenged'], services: ['surveillance-smart-security', 'training-simulation', 'intelligence-counterintelligence'] },
  { id: 'paramilitary', name: 'Paramilitary organisations', text: 'Support for services that guard borders, assets, roads and public order.', risks: ['Wide areas with limited personnel', 'Uneven training and readiness', 'Communications in remote places'], services: ['training-simulation', 'surveillance-smart-security', 'defence-technology-support'] },
  { id: 'infrastructure', name: 'Critical infrastructure', text: 'Power, water, telecoms, transport and energy: sites where a short stoppage reaches a long way.', risks: ['Vandalism, theft and sabotage', 'Long, remote perimeters', 'Industrial systems reachable from the internet'], services: ['physical-infrastructure-protection', 'surveillance-smart-security', 'cybersecurity-digital-defence'] },
  { id: 'corporate', name: 'Corporate organisations', text: 'Security that protects staff, premises and data without slowing the business.', risks: ['Fraud, theft and insider misuse', 'Travelling staff and executives', 'Phishing and payment scams'], services: ['threat-risk-assessment', 'cybersecurity-digital-defence', 'protective-security'] },
  { id: 'education', name: 'Educational institutions', text: 'Campuses that are welcoming by design, with pupils and students to protect.', risks: ['Open campuses and many entry points', 'Abduction and transport risk', 'Staff who have never practised a lockdown'], services: ['emergency-disaster-response', 'physical-infrastructure-protection', 'training-simulation'] },
  { id: 'worship', name: 'Worship centres', text: 'Large gatherings at known times, in places that must stay open to all.', risks: ['Crowd movement and evacuation', 'Volunteers with little security training', 'Attack or theft during services'], services: ['threat-risk-assessment', 'training-simulation', 'emergency-disaster-response'] },
  { id: 'high-value', name: 'High-value facilities', text: 'Vaults, data centres, warehouses and laboratories, where one breach is enough.', risks: ['Targeted, well-planned intrusion', 'Insider knowledge', 'Loss during movement'], services: ['physical-infrastructure-protection', 'surveillance-smart-security', 'intelligence-counterintelligence'] },
  { id: 'executives', name: 'Executives & VIPs', text: 'Protection for people whose role, profile or wealth makes them a target.', risks: ['Predictable routines', 'Exposure on roads and at events', 'Personal information online'], services: ['protective-security', 'threat-risk-assessment', 'cybersecurity-digital-defence'] },
  { id: 'communities', name: 'Communities', text: 'Estates, towns and local groups working out how to look after each other.', risks: ['Slow or unclear response', 'No shared way to report concerns', 'Flood, fire and local unrest'], services: ['emergency-disaster-response', 'training-simulation', 'strategic-security-advisory'] },
];

// Exposure check. `order` breaks ties: lower numbers are raised first.
export const questions = [
  { id: 'threats', pillar: 'intelligence', order: 2, q: 'We have a written list of the threats we face, and someone reviewed it in the last 12 months.', gap: 'No current picture of your threats', first: 'Spend an hour with three colleagues listing what could go wrong, how likely it is and what it would cost. Date it.', service: 'threat-risk-assessment' },
  { id: 'owner', pillar: 'intelligence', order: 7, q: 'One named senior person is responsible for security decisions.', gap: 'Nobody clearly owns security', first: 'Name one person this week, name a deputy, and tell everyone who they are.', service: 'strategic-security-advisory' },
  { id: 'access', pillar: 'protection', order: 3, q: 'We can say who is on our premises right now, including visitors and contractors.', gap: 'You cannot say who is on site', first: 'Start one sign-in point for visitors and contractors, with time in, time out and host.', service: 'physical-infrastructure-protection' },
  { id: 'travel', pillar: 'protection', order: 8, q: 'Senior or at-risk staff vary their routes and routines, and someone knows when they should arrive.', gap: 'Key people are easy to predict', first: 'Agree a check-in time for every significant journey, and what happens if it is missed.', service: 'protective-security' },
  { id: 'monitoring', pillar: 'technology', order: 4, q: 'Someone watches our cameras and alarms, and we have timed how long a response takes.', gap: 'Alarms and cameras without a tested response', first: 'Trigger an alarm on purpose and time how long it takes for someone to act on it.', service: 'surveillance-smart-security' },
  { id: 'cyber', pillar: 'technology', order: 5, q: 'Important accounts need a second login step, and we have restored from a backup in the last six months.', gap: 'Accounts and data are open to loss', first: 'Turn on two-step login for email and banking today. Then restore one file from backup.', service: 'cybersecurity-digital-defence' },
  { id: 'plan', pillar: 'training', order: 1, q: 'We have a short written plan that says who to call and where people go in an emergency.', gap: 'No usable emergency plan', first: 'Write one page: who decides, who calls, the emergency number (112) and where people meet. Put it on the wall.', service: 'emergency-disaster-response' },
  { id: 'drill', pillar: 'training', order: 6, q: 'Our staff have practised an emergency in the last 12 months.', gap: 'Your people have not practised', first: 'Run a 15-minute evacuation drill this month, and write down three things to fix.', service: 'training-simulation' },
  { id: 'equipment', pillar: 'innovation', order: 9, q: 'Our security equipment is maintained, and we know what needs replacing and when.', gap: 'Equipment may fail when you need it', first: 'List every camera, alarm, lock and radio with its age, and test each one.', service: 'defence-technology-support' },
  { id: 'learning', pillar: 'innovation', order: 10, q: 'After an incident or near miss, we record it and change something.', gap: 'Incidents are not turning into improvements', first: 'Start a simple log: date, what happened, what you changed.', service: 'strategic-security-advisory' },
];

export const standards = [
  ['Technical excellence', 'Engineering and delivery to specification.'],
  ['Data security', 'Client information handled and protected with care, from first call to final report.'],
  ['Disciplined systems', 'Technology administered to rigorous standards, by people who know how to run it.'],
  ['Operational integrity', 'Work carried out as it was planned and briefed.'],
];
