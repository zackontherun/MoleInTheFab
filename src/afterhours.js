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
  // Only fictional staff speak here. Three shipment results, then a closing exchange.
  const wife = 'Mrs Juang', chio = 'Chio Bu', aunty = 'Cleaner Aunty', dino = 'Dinobu', kak = 'Kak HR';
  const affairs = [
    { lover: aunty, scenes: [
      [[ceo, 'Babe, come back to bed. My wife’s in KL.'],
       ['Ah Beng', 'Wah, Chio Bu. You and Hensen ah?'],
       [chio, 'I’m in KL. With his wife.']],
      [[wife, 'Hensen, why is Cleaner Aunty in your hotel room?'],
       [ceo, 'She was changing the sheets.'],
       [aunty, 'After we slept together lah. Before that they were clean.']],
      [[aunty, 'Anyway, whose green bra was under the pillow?'],
       [dino, 'Mine. I stayed over on Monday.'],
       [aunty, 'Girl, you left your EZ-Link card also.']],
      [[wife, 'I’ve changed the locks.'],
       [ceo, 'Where am I supposed to sleep?'],
       [aunty, 'Ask Chio Bu. Only one you haven’t asked.'],
       [chio, 'He asked.']]
    ]},
    { lover: dino, scenes: [
      [[ceo, 'Wear that sexy little green number to bed again tonight?'],
       ['Ah Lian', 'Chio Bu, your green dress ah?'],
       [chio, 'Mine’s at the dry cleaner.']],
      [[dino, 'Hensen, I nearly died sleeping with you in that dinosaur suit.'],
       [ceo, 'You said you were into it.'],
       [dino, 'I said I was HOT.']],
      [[aunty, 'He made you wear it too?'],
       [dino, 'Wait. You slept with him?!'],
       [aunty, 'Girl, who do you think sewed the zip?']],
      [[wife, 'You claimed $380 for a dinosaur suit?'],
       [ceo, 'It was for the company D&D.'],
       [wife, 'Then why is the zip THERE?']]
    ]},
    { lover: kak, scenes: [
      [['Ah Beng', 'Boss put “Sleepover ❤️” on the company calendar.'],
       ['Ah Lian', 'Chio Bu confirm going.'],
       [chio, 'I’m the one who clicked Decline.']],
      [[wife, 'Hensen, who the hell are you sleeping with?'],
       [ceo, 'I’d like HR present for this conversation.'],
       [kak, 'I was present last night too, sayang.']],
      [[kak, 'He gave me a bracelet after. It says “One & Only”.'],
       [aunty, 'Makcik, I got one too. Turn it over.'],
       [kak, 'Why does mine say 004?']],
      [[wife, 'Hensen. Why did you buy twelve “One & Only” bracelets?'],
       [ceo, 'Minimum order quantity.']]
    ]},
    { lover: dino, scenes: [
      [['Ah Lian', 'Someone spent the night in Hensen’s suite.'],
       ['Ah Beng', 'Chio Bu lah. Her heels were outside.'],
       [chio, 'I lent them to someone.']],
      [[wife, 'Dinobu, did you sleep with my husband?'],
       [dino, 'Yes, but I wasn’t the one wearing the heels.'],
       [chio, 'HENSEN. You stretched my fucking shoes.']],
      [[kak, 'I told him to buy his own pair. Size 43.'],
       [dino, 'How come you know his size?'],
       [kak, 'We’ve been sleeping together since the D&D.']],
      [[chio, 'Mrs Juang, you PayNow’d me double for the heels.'],
       [wife, 'Keep it.'],
       [wife, 'I want the lift CCTV.']]
    ]},
    { lover: aunty, scenes: [
      [[ceo, 'Darling, your earring’s still under my pillow.'],
       ['Ah Beng', 'Oi Chio Bu, go collect.'],
       [chio, 'Both mine are here. Zoom in.']],
      [[wife, 'That’s Cleaner Aunty’s earring.'],
       [ceo, 'She dropped it while cleaning our flat.'],
       [aunty, 'Six months we’ve been sleeping together. When have I ever cleaned your flat?']],
      [[kak, 'Six months? He told me I was his first.'],
       [aunty, 'You also slept with him, Makcik?'],
       [kak, 'Every staff retreat. I organise them.']],
      [[wife, 'Why does a chip company need a staff retreat every Thursday?'],
       [kak, 'It doesn’t. I’ve cancelled the next 36.']]
    ]},
    { lover: kak, scenes: [
      [['Ah Lian', 'Boss bought a Cartier necklace. Who’s he sleeping with?'],
       ['Ah Beng', 'Chio Bu just posted it on Insta.'],
       [chio, 'I sell them. You want one?']],
      [[ceo, 'Yes, I slept with a colleague. I’ve already disclosed it to HR.'],
       [kak, 'Hensen. You whispered “I love you” in bed.'],
       [kak, 'That’s not a disclosure.']],
      [[dino, 'He told me he loved me last night too.'],
       [kak, 'In bed?'],
       [dino, 'In the lift. We didn’t make it to the bed.']],
      [[wife, 'Kak, can I have a copy of his performance review?'],
       [kak, 'Which one?'],
       [wife, 'The one where you wrote “finishes well ahead of schedule”.']]
    ]},
    { lover: aunty, scenes: [
      [[wife, 'Who keeps opening my front door at 2 am?'],
       [ceo, 'Smart lock issue. IT looking into it.'],
       ['IT Raj', 'Your wife just added me to the chat. Please don’t do this to me.']],
      [[aunty, 'Hensen, you changed the PIN?'],
       [ceo, 'Aunty comes early to clean.'],
       [aunty, 'At 2 am I come to sleep with you. Cleaning starts at 8.']],
      [[wife, 'How long has this been going on?'],
       [aunty, 'Since he asked me to stay back for OT.'],
       ['OT Ghost', 'He approved yours?!']],
      [[ceo, 'Darling, why can’t I get in?'],
       [wife, 'Smart lock issue.'],
       ['IT Raj', 'Resolved. Closing ticket.']]
    ]},
    { lover: kak, scenes: [
      [[ceo, 'Please accept the recurring one-to-one. Same hotel, same room.'],
       ['Ah Lian', 'Boss, you invited All Staff.'],
       ['Kopi Uncle', 'Breakfast included?']],
      [[kak, 'Everyone decline except me.'],
       [wife, 'Is HR investigating my husband?'],
       [kak, 'No, we’ve been sleeping together since April. I’m just fixing the invite.']],
      [[ceo, 'I deleted the whole series.'],
       [kak, 'You deleted one occurrence.'],
       ['Ah Lian', 'Wah, got until 2029.']],
      [[wife, 'I accepted the next one.'],
       [ceo, 'Why?'],
       [wife, 'You’ve never planned three years ahead with me.']]
    ]},
    { lover: dino, scenes: [
      [['Kopi Uncle', 'Boss, your phone connected to the pantry speaker.'],
       [ceo, 'What did you hear?'],
       ['Kopi Uncle', 'Nothing. We all heard it twice.']],
      [[dino, 'Hensen, delete my voice note.'],
       [wife, 'What voice note?'],
       [dino, 'I asked him to stop saying “another record quarter” every time we sleep together.']],
      [[ceo, 'Can everyone please keep this within these four walls?'],
       ['IT Raj', 'Your mic is still live.'],
       ['Ah Beng', 'Investor call got 800 people, boss.']],
      [[wife, 'Anyone recorded the call?'],
       [ceo, 'Please don’t.'],
       [wife, 'Too late. I’m reading the analyst report. “Weak performance, strong guidance.”']]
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

  const afterDark = {
    clean: [
      [[ceo, 'Room 812. Wear what you wore last night.'], ['Sales', 'Hensen, {client} is in this chat.'], ['{client}', 'I know. I’m in 812.']],
      [['Finance', 'The {price} landed.'], [ceo, 'I just came.'], ['HR', 'We’ve discussed this. Say “arrived”.']],
      [[ceo, 'That was the best performance I’ve seen in bed.'], ['HR', 'Boardroom, Hensen.'], [ceo, 'No, the boardroom was yesterday.']],
      [[ceo, 'I want to thank everyone who stayed late.'], ['Security', 'Especially whoever set off the motion sensor in the stationery cupboard.']],
      [[ceo, 'My wife thinks I’m in Tokyo closing this deal.'], ['Mrs Juang', 'I’m at arrivals. Take your time.']],
      [['Finance', 'Why is there a king suite on the client bill?'], [ceo, 'We were negotiating terms.'], ['{client}', 'We signed over Zoom.']],
      [[ceo, 'Give {lead} and {partner} a raise.'], ['HR', 'In salary, correct?'], [ceo, 'I hate that you have to ask.']],
      [[ceo, 'Is it too late to pull out?'], ['Legal', 'The contract is signed.'], [ceo, 'Wrong chat.']],
      [['{client}', 'Excellent service. We’ll come again.'], ['HR', 'Hensen, I can see you typing. Don’t.']],
      [['HR', 'Who booked the two-hour hotel stay as a sales demo?'], [ceo, 'It was a hands-on session.'], ['Finance', 'You claimed twelve minutes.']],
      [[ceo, 'The team deserves a proper bonus.'], ['Finance', 'Finally.'], [ceo, 'Sorry. Autocorrect. I meant booze.']],
      [[ceo, 'Open the champagne. We just made {price}.'], ['Mrs Juang', 'We made half that. Check your email.']],
      [['HR', 'The client loved the presentation.'], ['IT', 'Next time, stop sharing before you open Tinder.']],
      [[ceo, 'Great work. I’m getting us a bigger office.'], ['HR', 'Please start with frosted glass. We can see everything.']]
    ],
    leak: [
      [[ceo, 'WHERE THE FUCK ARE MY CHIPS?'], ['Logistics', 'Beijing.'], [ceo, 'WHY DID I GET A THANK-YOU CARD?']],
      [[ceo, 'We’re missing {price} in chips. Who got rich?'], ['HR', '{lead} and {partner}, please move the matching Porsches out of the fire lane.']],
      [[ceo, 'Who screwed me on this deal?'], ['HR', 'Professionally?'], [ceo, 'Yes.'], ['HR', 'That narrows it down.']],
      [['{client}', 'Your CEO promised to deliver personally.'], ['Mrs Juang', 'He’s been promising me that for years.']],
      [[ceo, 'Come over. My wife’s out.'], ['Security', 'This is the incident channel.'], ['Mrs Juang', 'Leave it here. It’s an incident.']],
      [['HR', 'Whoever sold the chips on Carousell, take the listing down.'], ['HR', 'And for fuck’s sake, remove “meet at office lobby”.']],
      [['Security', 'We need the hotel footage from last night.'], [ceo, 'How much to make this go away?'], ['Security', 'We meant the loading bay.']],
      [[ceo, 'How the hell is China launching our chip before we do?'], ['Sales', 'To be fair, they picked it up themselves.']],
      [['Finance', 'We lost {price}.'], [ceo, 'I’ll take full responsibility.'], ['HR', 'He’s changed the group name to “Full Responsibility” and left.']],
      [[ceo, 'Search every bloody bag.'], ['Security', 'Even the pink one under your desk?'], [ceo, 'The chips aren’t that small.']],
      [[ceo, 'Who gave the buyer my private number?'], ['HR', 'You put it on the invoice.'], [ceo, 'That’s my burner for affairs.']],
      [['{client}', 'Are we getting screwed here?'], ['Legal', 'We prefer “unexpected change of destination”.']],
      [[ceo, 'Get {lead} and {partner} in my office. Now.'], ['HR', 'Door open this time, please.']],
      [['Security', 'Someone flew the chips to Shanghai in a suitcase.'], [ceo, 'Economy?'], ['Finance', 'Business. They claimed the fucking miles.']]
    ]
  };
  const data = { ceo, orders, banter, afterDark, affairs, pickAffair, threads, incidents };
  if (typeof module !== 'undefined' && module.exports) module.exports = data;
  else root.AfterHours = data;
})(typeof window !== 'undefined' ? window : globalThis);
