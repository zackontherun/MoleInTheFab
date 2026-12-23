// Legacy story data for file-based saves. New games use the sales chats below.
// Each thread has three exchanges (Hensen / Night Shift) and a closing line from his wife.
(function (root) {
  const ceo = 'Hensen Juang';
  const threads = [
    ['Room 808',
      ['Same suite tonight? I miss sleeping with my favourite engineer.', 'Hensen, there are two pairs of heels here. Neither pair is mine.'],
      ['One pair is my wife’s.', 'That was the pair I was less worried about.'],
      ['I got us a different room.', 'You sent me a calendar invite. Your wife has proposed a new time.'],
      'I kept the suite. Hensen is collecting his clothes from the ice machine.'],
    ['The family plan',
      ['Best night of my life. Who knew a chip engineer could do that?', 'Anyone with access to your shared photo album, apparently.'],
      ['I’ve disabled family sharing.', 'Your wife already liked the photo.'],
      ['Which one?', 'The one where you’re asleep in my bed wearing her eye mask.'],
      'I’ve taken Hensen off the family plan. There are now six free slots.'],
    ['The night shift',
      ['Come to bed. I told my wife I’m supervising the night shift.', 'I’m literally the engineer supervising the night shift.'],
      ['Then who was that I just kissed in the car park?', 'Your optometrist. She wants you back on the stronger prescription.'],
      ['Can we keep our affair between us?', 'The factory has a very strict three-person minimum at night.'],
      'I am now supervising the night shift. We’re fully staffed.'],
    ['Breakfast for two',
      ['You left your engineering pass on my bedside table again.', 'Send it down with breakfast. Just us this time.'],
      ['I ordered two kaya toast sets.', 'Three just arrived. One says “usual for Mrs Juang”.'],
      ['Don’t open the connecting door.', 'Too late. Your wife wants to know if you’re still seeing the pastry chef.'],
      'The chef and I have compared dates. And recipes.'],
    ['Shared expenses',
      ['Can I claim our night together as an engineering retreat?', 'Hensen, you booked a love hotel by the hour.'],
      ['I put it under rapid prototyping.', 'Finance wants to know why we needed seven attempts.'],
      ['What did you tell them?', 'That the first six were with a different engineer.'],
      'Finance approved the separation package. Mine.'],
    ['Private number',
      ['My wife caught me sneaking out of your flat. Tell her we work together.', 'We do. I design chips. You sleep with the engineers.'],
      ['Save my number as Aircon Servicing.', 'She just called to ask why you keep coming at midnight.'],
      ['Tell her it’s an emergency.', 'She’s booked you to service four units on Sunday. Bring a ladder.'],
      'The aircon is still dripping. I’ve left a very detailed review.'],
    ['Key collection',
      ['I want to wake up next to you every morning, my brilliant engineer.', 'You gave me a key to your condo. Does your wife know?'],
      ['She thinks you’re the property agent.', 'Then why did the actual agent just walk in wearing your shirt?'],
      ['Did she say anything?', 'She asked if I’m the other interested party.'],
      'Sold above asking. Vacant possession, effective immediately.'],
    ['The wrong chat',
      ['Still thinking about last night. Same bed after the engineering dinner?', 'You’ve sent this to a group called “Just Us”.'],
      ['Yes. Just us.', 'There are eleven people here, Hensen.'],
      ['I can explain.', 'Please do. The woman from the airport lounge is taking minutes.'],
      'I’ve renamed the group “Class Action”. Everyone can add members.']
  ];
  // Standalone incidents. The host draws without replacement.
  const incidents = [
    'Hensen slept with the engineer who designed facial recognition. His wife can now unlock his phone by rolling her eyes.',
    'Hensen told his wife he was in bed with a cold. The engineer he was in bed with has requested a correction.',
    'Hensen’s date asked if he was seeing anyone else. He asked whether she meant this quarter.',
    'Hensen spent the night with a stranger from the hotel bar. At breakfast she introduced herself as the new head of internal audit.',
    'Two women arrived for Hensen’s anniversary dinner. The waiter brought a third chair. He’s served Hensen before.',
    'Hensen booked a room for an affair under a false name. He used his own membership number for the points.',
    'Hensen sent “My wife’s away, come over” to All Engineering. Sixty people accepted. Fifty-nine chose Teams.',
    'The engineer Hensen is sleeping with asked where this was going. He sent her a live location. It was his other girlfriend’s flat.',
    'Hensen’s wife asked him to stop sleeping with people he meets at conferences. He’s moved the conference online. The hotel booking stands.',
    'A stranger in a lift asked Hensen if he was going down. Legal has asked us to stop the recording there.',
    'Hensen bought his girlfriend a bracelet and his wife a vacuum. The jeweller gift-wrapped the wrong receipt.',
    'Hensen tried to expense a night at a love hotel as penetration testing. IT would like its budget back.',
    'Hensen left a shirt at his lover’s flat. His wife recognised it on Carousell and offered to meet downstairs.',
    'A dating app matched Hensen with his divorce lawyer. She billed him for the first six messages.',
    'Hensen promised a flight attendant he was about to leave his wife. The pilot has asked him to sit down until the seatbelt sign goes off.',
    'Hensen took a stranger home from a wedding. His wife caught the bouquet. The photographer caught everything else.',
    'The external auditor confirmed she was sleeping with Hensen. She insists the relationship was immaterial. Hensen looks hurt.',
    'Hensen told the bartender he was single. His wife, two stools away, said “Give it ten minutes.”',
    'Hensen asked a software engineer to delete all traces of their affair. She closed the ticket as “Cannot reproduce”.',
    'Hensen’s girlfriend asked for a sign of commitment. He gave her a six-digit code that expired in thirty seconds.',
    'Hensen spent the night with his personal trainer. His watch congratulated him on a restful eight hours. She agreed.',
    'Hensen flew his lover to Bali on miles. His wife is the principal cardholder. She upgraded just one return ticket.',
    'Hensen and a stranger shared a cab, then a bed. The driver has returned the wedding ring to the pickup address.',
    'Hensen’s wife found a second phone. Hensen’s girlfriend found a third. They’re now assembling them in numerical order.',
    'Hensen told a date his marriage was open. His wife has asked him to point out exactly where she clicked Agree.',
    'Hensen invited a hardware engineer upstairs to look at his equipment. She brought a multimeter and charged the weekend rate.',
    'Hensen asked the hotel for discretion. The lobby screen now reads WELCOME BACK MR JUANG AND DIFFERENT GUEST.',
    'Hensen’s girlfriend called him a generous lover. Finance agrees. He used the company card.',
    'Hensen sent his lover a picture from bed. The mirror behind him has been appointed the prosecution’s star witness.',
    'The florist asked Hensen if he wanted the usual apology bouquet. He asked which branch this was.',
    'Hensen asked an engineer out for a drink. She replied “I’m married.” Hensen replied “Wah, same.” The conversation ended there.',
    'Hensen claimed his affair with a wedding planner was a misunderstanding. She has supplied a seating chart of the other misunderstandings.',
    'Hensen’s wife hired a private investigator. He asked whether she wanted tonight’s report or the season pass.',
    'Hensen’s old flame asked if he remembered their first night together. He confidently named the wrong country.',
    'Hensen took his girlfriend to a restaurant with no cameras. His wife’s mahjong group had the round table by the window.',
    'Hensen told the board his affairs were entirely private. The board has asked why it keeps getting Grab receipts for two breakfasts.',
    'Hensen woke up next to a stranger and asked for her number. She said “You saved me as Printer Toner in March.”',
    'Hensen brought his lover to the company D&D as his plus-one. His wife was presenting the long-service award.',
    'Hensen tried to check into a chalet under his lover’s name. The receptionist said “Oh, you must be Thursday.”',
    'Hensen told his wife he’d slept at the office. She asked which office. He said “Her place.”',
    'Hensen’s lover wanted a room with a view. They could see his entire family having brunch across the pool.',
    'Hensen’s hotel sent a feedback form asking how they could improve his stay. His wife has completed all fourteen pages.',
    'Hensen told an engineer their affair had no future. She opened the calendar and cancelled the recurring event for the next two years.',
    'Hensen left his wedding ring on the bedside table. The hotel put it in a little bag with the other one.',
    'Hensen went speed dating in a fake moustache. The first woman asked how the kids were.',
    'Hensen matched with a woman whose profile said “no baggage”. He turned up with a cabin bag and a letter from his wife’s solicitor.',
    'Hensen’s wife found a love note written on a wafer diagram. Four engineers have identified the handwriting. Two recognised the poem.',
    'Hensen booked a couples massage with his girlfriend. His wife got the loyalty stamp.',
    'Hensen told a stranger at the bar he ran a company with 40,000 people. She asked how many of them knew he was married.',
    'Hensen asked a date if she liked a man in uniform. She said yes. He arrived in his cleanroom suit and spent twenty minutes taking it off.',
    'Hensen and his lover were spotted on the stadium kiss cam. Their attempt to hide was shown again in slow motion.',
    'Hensen’s girlfriend said she needed more space. He rented the unit next door. His wife chaired the condo committee that approved it.',
    'Hensen called his lover “the only one”. His car connected to Bluetooth and announced “Incoming call from Only One Two”.',
    'Hensen’s affair with the karaoke host ended when she dedicated “Stand By Your Man” to his wife and handed her the microphone.'
  ];
  // All sales are fictional. Money is flavour only. Each contract still earns one point.
  const orders = [
    ['MegaCloud', 10000, 250], ['Helio AI', 8000, 200], ['PixelPeak', 4000, 100],
    ['Lion City Labs', 6000, 150], ['Orbit Compute', 12000, 300], ['ByteBurger', 2000, 50],
    ['Kopi Robotics', 3600, 90], ['Stratus Bank', 5000, 125], ['Moonshot AI', 14000, 350],
    ['Pacific Cloud', 9600, 240], ['Jade Systems', 7200, 180], ['Midnight Labs', 11000, 275]
  ].map(([customer, quantity, millions]) => ({ customer, quantity, millions }));

  // Placeholders refer only to the public order and the pair. Never identify a Spy in a joke.
  const banter = {
    clean: [
      [[ceo, 'Great job, {lead} and {partner}. Drinks on me.'], ['Finance', 'He means the water dispenser.']],
      [['{client}', 'We’ve received all {qty} chips.'], ['Sales', 'Could you put that in writing? My dad still thinks I sell crisps.']],
      [[ceo, 'I’m giving everyone Friday off.'], ['HR', 'Friday is a public holiday.'], [ceo, 'You’re welcome.']],
      [['HR', 'We’ve ordered pizza to celebrate the {price} deal.'], ['Finance', 'One slice per person. Crust counts.']],
      [[ceo, 'I’m taking the team to Japan.'], ['Travel desk', 'He means the Japanese stall downstairs.']],
      [['IT', 'Our AI chips just passed every test.'], [ceo, 'Excellent. Can one of them get me back into my email?']],
      [[ceo, 'Huge thanks to {lead} and {partner}.'], ['HR', 'He’s just tagged two people from another company.']],
      [['Sales', '{client} wants another batch.'], ['Finance', 'Let’s enjoy the six minutes before Hensen discovers a new hobby.']],
      [[ceo, 'What did we learn from this sale?'], ['HR', 'You were on leave. We’re looking into a pattern.']],
      [['Finance', 'Payment received. {price}.'], [ceo, 'Great. Get the good biscuits out for the auditors.']]
    ],
    leak: [
      [[ceo, 'Where are my {qty} chips?'], ['Logistics', 'They’ve just checked in at Shanghai. Your luggage is still in Frankfurt.']],
      [['{client}', 'The box is empty.'], ['Sales', 'Please rate the packaging separately.']],
      [['HR', 'A reminder that “work from home” applies to employees.'], ['HR', 'Please stop taking the inventory home.']],
      [['Finance', 'We just lost {price}.'], [ceo, 'Can we save on printing?'], ['Finance', 'Yes. We’ll email your resignation.']],
      [[ceo, 'Pull the CCTV of {lead} and {partner}.'], ['Security', 'It’s a very clear picture of your thumb.']],
      [['{client}', 'Tracking says “delivered”. To whom?'], ['Logistics', 'Someone in Shenzhen gave us five stars.']],
      [[ceo, 'Get me the person responsible.'], ['IT', 'The org chart points to you.']],
      [['Security', 'Someone used a company van.'], [ceo, 'How do you know?'], ['Security', 'We got the ERP bill.']],
      [[ceo, 'Nobody leaves until the chips turn up.'], ['HR', 'Fine. Please approve overtime for 8,000 staff.'], [ceo, 'See you tomorrow.']],
      [['{client}', 'We ordered {qty} AI chips.'], ['{client}', 'Why is there one bag of sour cream and onion in the box?']]
    ]
  };
  // Dialogue is always between fictional staff. Nobody at the table is assigned a romance.
  const wife='Mrs Juang', chio='Chio Bu', aunty='Cleaner Aunty', dino='Dinobu', kak='Kak HR', it='IT Raj';
  const affairs = [
    {lover:aunty,scenes:[
      [[ceo,'Can the hotel please stop emailing my receipts to All Staff?'],[it,'They’re coming from your scanner.']],
      [[ceo,'Cleaner Aunty was in my room because she was cleaning.'],[aunty,'I was on leave.']],
      [[wife,'Did you enjoy the stay?'],[aunty,'Room was nice. He snores.']],
      [[ceo,'Can someone remove my wife from this group?'],[it,'She’s the admin.'],['System','Mrs Juang removed Hensen Juang.'],[wife,'Done.']]
    ]},
    {lover:dino,scenes:[
      [['Ah Beng','Chio Bu, your heels are outside the boss’s suite.'],[chio,'I lent them out.']],
      [[wife,'Dinobu, were you there last night?'],[dino,'Yes. Those aren’t my heels though.']],
      [[ceo,'Dinobu was helping me rehearse my speech.'],[dino,'You fell asleep halfway through.']],
      [[wife,'Did he thank you in the speech?'],[dino,'Yes. He called me his wife.']]
    ]},
    {lover:kak,scenes:[
      [[ceo,'Please accept the recurring one-to-one. Same hotel.'],['Ah Lian','You invited the whole company.']],
      [[kak,'Everyone decline except me.'],[wife,'Is this an HR matter?'],[kak,'It is now.']],
      [[ceo,'I cancelled the series.'],[it,'You cancelled one occurrence.'],[kak,'I’m still seeing him on Thursdays.']],
      [[wife,'I accepted the next one.'],[ceo,'Why?'],[wife,'You’ve never planned three years ahead with me.']]
    ]},
    {lover:dino,scenes:[
      [['Kopi Uncle','Boss, your phone is connected to the pantry speaker.'],[ceo,'Did anyone hear that?'],['Kopi Uncle','Twice.']],
      [[ceo,'Dinobu, please delete that voice note.'],[dino,'Then stop saying “record quarter” in bed.']],
      [[ceo,'Please keep this within these four walls.'],[it,'Your investor call is still running.']],
      [[wife,'The analyst report is out.'],[ceo,'And?'],[wife,'Weak performance. Strong guidance.']]
    ]},
    {lover:aunty,scenes:[
      [[ceo,'I left my watch at yours.'],['Wayang King','Checking the meeting rooms now, sir.']],
      [[aunty,'It’s under my pillow.'],[ceo,'Thank you.'],[aunty,'Same side as last time.']],
      [[wife,'I bought him that watch for our anniversary.'],[aunty,'I know. He set an alarm for it.']],
      [[wife,'He forgot anyway.'],[aunty,'Sorry. I hit snooze.']]
    ]},
    {lover:kak,scenes:[
      [['Ah Lian','Boss put “Sleepover” on the shared calendar.'],['Ah Beng','Chio Bu?'],[chio,'I’m the one who declined.']],
      [[wife,'Hensen, who were you with?'],[ceo,'I’d like HR present for this conversation.'],[kak,'I was present last night too.']],
      [[kak,'He gave me a bracelet engraved “One & Only”.'],[aunty,'Turn it over.'],[kak,'004?']],
      [[wife,'Why did you order twelve?'],[ceo,'Minimum order quantity.']]
    ]},
    {lover:aunty,scenes:[
      [[ceo,'Babe, come back to bed. My wife’s in KL.'],['Ah Beng','Chio Bu?'],[chio,'I’m in KL. With his wife.']],
      [[aunty,'You said she was in Penang.'],[ceo,'Can we take this offline?']],
      [[wife,'Aunty, when did this start?'],[aunty,'The day you asked me to keep an eye on him.']],
      [[wife,'I’ve changed the locks.'],[ceo,'Where am I supposed to sleep?'],[aunty,'I’ve changed mine too.']]
    ]},
    {lover:kak,scenes:[
      [[kak,'Reminder to declare any close personal relationships at work.'],[ceo,'How close?']],
      [[kak,'You left your shirt at my place. That close.'],[ceo,'Received, thanks.']],
      [[wife,'He declared me as a dependent.'],[kak,'He declared me as a mentor.']],
      [[wife,'Who approved the form?'],[kak,'I’ll recuse myself next year.']]
    ]},
    {lover:dino,scenes:[
      [[ceo,'Who changed my home address in the taxi app?'],[it,'It learns from where you spend the night.']],
      [[dino,'That’s my block.'],[ceo,'I can explain.'],[dino,'Use the side gate.']],
      [[wife,'Does the guard know him?'],[dino,'He has a season parking pass.']],
      [[ceo,'I’m coming home.'],[wife,'Let’s see where it takes you.']]
    ]}
  ];

  // Rotate the three leads and alternate their scripts on the host's device.
  function pickAffair(recent, roll) {
    const seen = Array.isArray(recent) ? recent.filter(i => Number.isInteger(i) && affairs[i]).slice(-5) : [];
    const last = seen.slice(-2).map(i => affairs[i].lover);
    const choices = affairs.map((_, i) => i).filter(i => !last.includes(affairs[i].lover));
    const fresh = choices.filter(i => !seen.includes(i));
    const pool = fresh.length ? fresh : choices;
    return pool[Math.floor(roll * pool.length)];
  }

  // Keep archived chat indices usable without repeating the story between its four beats.
  const afterDark = banter;
  function beats(projects, over) {
    if (!projects.length) return 0;
    if (over && projects.length >= 4) return 4;
    const missing=projects.filter(r=>r.kind==='leak').length;
    if (Math.max(missing,projects.length-missing)>=4) return 3;
    return projects.length>=3 ? 2 : 1;
  }
  const data = { beats, ceo, orders, banter, afterDark, affairs, pickAffair, threads, incidents };
  if (typeof module !== 'undefined' && module.exports) module.exports = data;
  else root.AfterHours = data;
})(typeof window !== 'undefined' ? window : globalThis);
