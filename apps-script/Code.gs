/**
 * Dyski, Sound Maps | Duets backend.
 * Lives inside the Google Sheet (Extensions > Apps Script). See README.md for setup.
 *
 * Tabs it uses (created by "Sound Maps > Set up the sheet"):
 *   People: everyone who signs up
 *   Pairs:  every pairing, its private link, check ins, the submitted track and what is published
 *   Settings: the round's dates, links and rules (edit freely)
 *   Emails: the wording of every email, and when the scheduled ones go out (edit freely)
 * Map data for each place is saved as small JSON files in a Drive folder.
 */

/* ---------- settings and email wording live in the Sheet ----------
   The "Settings" and "Emails" tabs are created by Sound Maps > Set up the sheet.
   Change anything there and it is used straight away. The values below are only the starting defaults. */

const DEFAULT_SETTINGS = [
  ['signups close', '3 January 2027', 'Shown on the site and in emails'],
  ['signups close date', '2027-01-03', 'The close as a date (year-month-day). After this the sign up form says sign ups have closed'],
  ['first pairing', '2027-01-04', 'The day everyone is paired (year-month-day). Before this the pair button asks first'],
  ['first pairing text', 'Monday 4 January', 'The pairing day, as people read it'],
  ['weeks per pair', 4, 'How long each pair has, counted from the day their score is emailed'],
  ['last pieces due', '2027-02-04', 'No deadline goes past this date (year-month-day)'],
  ['launch', 'February 2027', 'When the Duets album comes out, with its listening party'],
  ['residency link', 'https://dyski.co/Sound-Maps-Residency', 'The Sound Maps residency page'],
  ['album link', 'https://dyski.bandcamp.com/', 'The Sound Maps | Duets album on Bandcamp'],
  ['mailing list', 'https://dyski.co/Subscribe', 'Where people join the Dyski mailing list'],
  ['site', 'https://soundmaps.dyski.co/', 'The website'],
  ['admin email', 'dion@dyski.co', 'Gets the daily summary and new track alerts'],
  ['reply to', 'dion@dyski.co', 'Where replies to every email go'],
  ['questions reminder', '2026-12-30', 'The day the pairing questions reminder goes, once, only to people who have not answered (year-month-day). Leave empty for no reminder'],
  ['from name', 'Dyski, Sound Maps | Duets', 'The sender name people see'],
  ['max collabs', 2, 'Most pieces one person can make'],
  ['keep apart countries', 'United Kingdom, United States', 'People in these countries are not paired with someone in the same country, unless they asked to be (the same group in their pair rule). Separate with commas'],
  ['students together', 'yes', 'yes or no: in the draw, students are only paired with students, and everyone else with people who are not. Two people in the same group in their pair rule can still be paired'],
  ['max hours apart', 9, 'Avoid pairing people more hours apart than this, if anyone else is free'],
  ['check in after days', 7, 'Days after the score goes out before the check in email'],
  ['split after days', 3, 'Days to wait for a quiet partner before re-pairing'],
  ['remind days before', 4, 'Days before a pair\'s deadline for the reminder'],
  ['daily summary', 'yes', 'yes or no: a morning email to the admin with how things are going'],
  ['friend wait days', 10, 'Anyone who invites a friend: if nobody has said yes after this many days, they go into the main draw on the pairing day instead. An invited friend can still say yes this long after sign ups close'],
  ['invites per day', 100, 'Most friend invitations sent in one day, across everyone, so Dyski email stays in good standing'],
  ['automatic pairing', 'yes', 'yes or no: at 8am on the pairing day, propose pairs for everyone waiting and email you the list. Nobody is emailed until you use Approve proposed pairs']
];
/* settings from the January plan that are no longer used; the update step removes them from the Settings tab */
const OLD_SETTINGS = ['round name', 'pairs published', 'due', 'due date', 'call', 'calls', 'call link', 'call time', 'christmas extra week', 'min to pair', 'longest wait days'];
const OLD_EMAILS = ['ready', 'call'];
const SNAP_DEGREES = 0.01;   // locations are rounded to about 1 km, so nobody's exact spot is ever stored or shown
const DRIVE_FOLDER_NAME = 'Sound Maps place data';

/* who gets each email and when is fixed in the script; what it says is up to you in the Emails tab.
   Words in {curly brackets} are filled in for each person. */
const DEFAULT_EMAILS = [
  ['signup', 'Straight away, whenever someone signs up (until Sunday 3 January)', "You're signed up for Sound Maps | Duets",
    "Hello {name},\n\nThanks for signing up to Sound Maps | Duets from {place}.{questions line}\n\nThe first pairs go out on {first pairing text}. You'll get an email with the name of the person you've been paired with and a link to your score, and then the month of January to make a piece together, taking as little or as much time as you like.\n\nWhile you wait, have a look at [how to read a graphic score]({site}#about), or browse the [graphic scores archive]({site}archive.html).\n\nKnow someone who might be interested in something like this? Send them [soundmaps.dyski.co]({site}).\n\nIf you can no longer take part, you can [leave at any time]({leave link}).\n\nDion\nDyski", ''],
  ['email signup', 'Straight away, to anyone who signed up by email (mostly from China, where the form does not load), once they are in the sheet', "You're signed up for Sound Maps | Duets",
    "Hello {name},\n\nThank you for signing up to Sound Maps | Duets from {place}. You're on the list, and the pairs go out on {first pairing text}. We'll email you the name of the person you've been paired with and your score. If the score page won't open for you, let us know and we'll send it as a picture.{ai line}\n\nFour short questions help us with the pairing. Answer any you like by replying to this email, in English or Chinese:\n\n1. Where are you with your music now: new to it, doing it alongside other work, releasing or performing, or is it your job?\n2. What do you mostly make?\n3. Would you like a partner who makes similar things, different things, or a surprise?\n4. What would you like to get out of your Duet?\n\nIf you'd rather make your piece with a friend, send us their name and email.\n\nMachine translation:\n\n{name}，你好！\n\n感谢你报名参加 Sound Maps | Duets（声音地图｜二重奏），地点为 {place}。你已在名单中，配对将于1月4日（星期一）发出。届时我们会通过电子邮件告诉你搭档的名字，并附上你们的乐谱。如果乐谱页面打不开，请告诉我们，我们会以图片形式发给你。{ai line zh}\n\n下面四个简短的问题可以帮助我们配对。直接回复这封邮件即可，想答哪个就答哪个，中文或英文都可以：\n\n1. 你目前的音乐状况：刚刚开始、在其他工作之余创作、发行或演出作品，还是以此为职业？\n2. 你主要创作什么？\n3. 你希望搭档的创作与你相似、与你不同，还是给你一个惊喜？\n4. 你希望从这次二重奏中收获什么？\n\n如果你更想和朋友一起创作，请把对方的名字和电子邮箱发给我们。\n\nAll the best,\nDion", ''],
  ['email adult', 'Straight away, to anyone who signed up by email without saying they are 18 or over', "Sound Maps | Duets: one question before you're signed up",
    "Hello {name},\n\nThank you for your email about Sound Maps | Duets. Before we add you, can you confirm that you're 18 or over? Just reply to this email.{ai line}\n\nMachine translation:\n\n{name}，你好！\n\n感谢你来信报名 Sound Maps | Duets（声音地图｜二重奏）。在为你登记之前，请确认你已年满18岁。直接回复这封邮件即可。{ai line zh}\n\nAll the best,\nDion", ''],
  ['score', 'Monday 4 January, when you use Approve proposed pairs (or whenever you approve a pair you made by hand). Both people in each pair', "Your Sound Maps | Duets score: {place} and {partner place}",
    "Hello {name},\n\nYou've been paired with {partner} in {partner place} ({partner email}).\n\nHere's your score, on a page only the two of you can see:\n{score link}\n\nThis link is yours, so please don't forward it. {partner} has their own.\n\nThe page takes you through it step by step: say hello, choose an approach, decide how to read the score, make it, then send it in by {due}. Start by emailing {partner} to say hello. Don't wait for them to write first.\n\nIn February we'll share every piece, and we'll send you the details nearer the time.\n\nIf you can no longer take part, you can leave here and we'll pair {partner} with someone new: {leave link}\n\nDion\nDyski", ''],
  ['standby', 'Monday 4 January, when you approve, to anyone left without a partner', "Sound Maps | Duets: your partner is on the way",
    "Hello {name},\n\nWe haven't been able to pair you with anyone yet. You're first in line, and we'll email your score as soon as you have a partner.\n\nDion\nDyski", ''],
  ['checkin', 'Monday 11 January, a week after the scores go out. Each person', "How's it going with {partner}?",
    "Hello {name},\n\nA quick check in on your piece with {partner}. Click whichever fits:\n\nWe're in touch and working on it:\n{ok link}\n\nI haven't heard from {partner}:\n{silent link}\n\nPlease click one of these within three days, so we know you're still making it.\n\nIf your partner has gone quiet we'll pair you with someone new. Your piece is due {due}.\n\nIf you can't carry on, you can leave here: {leave link}\n\nDion\nDyski", ''],
  ['new partner', 'Automatically, the morning after someone\'s partner leaves or goes quiet, once there is someone new to pair them with', "Your new Sound Maps | Duets partner: {partner place}",
    "Hello {name},\n\nYou've been paired with someone new: {partner} in {partner place} ({partner email}).\n\nHere's your new score, on a page only the two of you can see:\n{score link}\n\nThis link is yours, so please don't forward it. The page takes you through it step by step.\n\nYou have until {due}. If you need a few more days, just reply.\n\nIf you can no longer take part, you can leave here: {leave link}\n\nDion\nDyski", ''],
  ['quiet partner', 'At the same time as new partner, to the person who went quiet', "Sound Maps | Duets: your pairing",
    "Hello {name},\n\nWe didn't hear back from you, so we've paired {partner} with someone new.\n\nIf you'd still like to take part, just reply and we'll find you a partner.\n\nDion\nDyski", ''],
  ['halfway', 'Monday 18 January, halfway to the deadline. Each pair that hasn\'t sent their piece', "Halfway there",
    "Hello {name},\n\nYou're halfway through. A few things that help:\n\nKeep it simple. A short piece you both like beats a long one you don't finish.\nSwap files early, even rough ones.\nYou don't have to use everything on the score.\n\nSend your piece in, and each say yes to sharing it, from your score page by {due}:\n{score link}\n\nDion\nDyski", ''],
  ['reminder', 'Thursday 28 January, 4 days before the 1 February deadline. Pairs who haven\'t sent their piece', "Your piece is due {due}",
    "Hello {name},\n\nA reminder that your piece with {partner} is due {due}. Send it in, and each say yes to sharing it, from your score page:\n{score link}\n\nIf you need a few more days, just reply.\n\nDion\nDyski", ''],
  ['received', 'Straight away, whenever a pair sends in their piece. Both people', "We've got your piece: {title}",
    "Hello {name},\n\nThanks, we've got \"{title}\" from you and {partner}.\n\nOne more step: each of you now needs to say yes to sharing it, on your score page. We only share your piece once you've both said yes.\n{score link}\n\nIn February we'll share every piece, and we'll send you the details nearer the time.\n\nIf you'd like to make music with people in person, the residency is here:\n{residency link}\n\nDion\nDyski", ''],
  ['late', 'Tuesday 2 February, the day after the deadline. Pairs who haven\'t sent their piece', "Need a few more days?",
    "Hello {name},\n\nYour deadline has passed and we haven't had your piece with {partner} yet. If you're nearly there, just reply and tell us when to expect it. If it's not going to happen, that's fine too.\n\nYou can still send it in, and each say yes to sharing it, from your score page:\n{score link}\n\nDion\nDyski", ''],
  ['invite', 'Straight away, whenever an alumnus invites a friend from their alumni page', "{inviter} would like to make a Sound Maps | Duets piece with you",
    "Hello {friend},\n\n{inviter} has been on a Dyski residency, and would like to make a piece of music with you for Sound Maps | Duets.\n\n{note}Sound Maps | Duets pairs two people in two places. You both get one graphic score, drawn from maps of both your places, and make a piece from it together, at a distance, some time in January. It can take as little or as much time as you like, and pieces are up to 5 minutes long. In February we'll share every piece. It's free, and you don't need to read music or have released anything before.\n\nTo say yes, add your place here and your shared score is made straight away:\n{invite link}\n\nGot a question for {inviter first}? Reply to this email and it goes straight to them. If you'd rather not take part, you don't need to do anything, and we won't email you again.\n\nDion\nDyski", ''],
  ['friend wait', 'Once, 10 days after an invitation if the friend has not said yes yet. The person who invited them', "Your invitation to {friend}",
    "Hello {name},\n\n{friend} hasn't said yes to your Sound Maps | Duets invitation yet.\n\nWould you like us to pair you with someone new instead? If so, click here:\n{yes link}\n\nIf you'd rather keep waiting for {friend}, you don't need to do anything.\n\nDion\nDyski", ''],
  ['friend invite', 'Straight away, whenever someone signing up invites a friend', "{inviter} would like to make a Sound Maps | Duets piece with you",
    "Hello {friend},\n\n{inviter} has signed up to Sound Maps | Duets, and would like to make a piece of music with you.\n\n{note}Sound Maps | Duets pairs two people in two places. You both get one graphic score, drawn from maps of both your places, and make a piece from it together, at a distance, some time in January. It can take as little or as much time as you like, and pieces are up to 5 minutes long. In February we'll share every piece. It's free, and you don't need to read music or have released anything before.\n\nTo say yes, add your place here and your shared score is made straight away:\n{invite link}\n\nGot a question for {inviter first}? Reply to this email and it goes straight to them. If you'd rather not take part, you don't need to do anything, and we won't email you again.\n\nDion\nDyski", ''],
  ['questions', 'Once, when you use Send the pairing questions to everyone. Everyone signed up and not yet paired', "How Sound Maps | Duets works from here",
    "Hello {name},\n\nThanks for signing up to Sound Maps | Duets. Here's what happens next.\n\n**Now**\nAnswer four quick questions to help us find you a partner. It takes two minutes, and you can leave any question blank.\n[Answer the questions]({questions link}){china line}\n\n**Sunday 3 January**\nSign ups and answers close. If you haven't answered, we'll surprise you with a partner.\n\n**Monday 4 January**\nYou're paired with someone elsewhere in the world, and we email you their name and a link to your paired page.\n\n**Your paired page**\nIt will have your graphic score, made from maps of both your places, a few notes on working with it, and the place to send in your piece. We're adding more to it over the coming weeks: a simple way to get started, different ways to collaborate at a distance, ideas for using the score, a few tools you might like to try, working together safely, and answers to common questions.\n\n**Monday 11 January**\nWe check in to see how it's going.\n\n**Monday 1 February**\nFinished pieces are due, sent in from your paired page.\n\n**February**\nWe share the pieces, with a listening party. We'll announce the date and format nearer the time.\n\nKnow someone who might be interested in something like this? Send them [soundmaps.dyski.co]({site}) or share our [Instagram post](https://www.instagram.com/p/DgxEUUWIjoq/).\n\nIf you can no longer take part, you can [leave at any time]({leave link}).\n\nThanks,\nDion", ''],
  ['questions paired', 'Once, with the pairing questions, instead of them. Anyone already paired (a friend, or an alumni pair)', "How Sound Maps | Duets works from here",
    "Hello {name},\n\nYou're already paired with {partners}, so here's what happens from here.\n\n**Your paired page**\nIt's at the link in your pairing email, and has your graphic score, a few notes on working with it, and the place to send in your piece. We're adding more to it over the coming weeks: a simple way to get started, different ways to collaborate at a distance, ideas for using the score, a few tools you might like to try, working together safely, and answers to common questions. It's worth a look again in early January.\n\n{second duet line}\n\n{check in line}\n\n**Monday 1 February**\nFinished pieces are due, sent in from your paired page.\n\n**February**\nWe share the pieces, with a listening party. We'll announce the date and format nearer the time.\n\nKnow someone who might be interested in something like this? Send them [soundmaps.dyski.co]({site}) or share our [Instagram post](https://www.instagram.com/p/DgxEUUWIjoq/).\n\nIf you can no longer take part, you can [leave at any time]({leave link}).\n\nThanks,\nDion", ''],
  ['questions invited', 'Once, with the pairing questions, instead of them. Anyone whose friend has not said yes yet', "How Sound Maps | Duets works from here",
    "Hello {name},\n\nThanks for signing up to Sound Maps | Duets, and for inviting {friend}. As soon as they say yes, your score is made and we email you both.\n\n{invited line}\n\n**Your paired page**\nIt will have your graphic score, made from maps of both your places, a few notes on working with it, and the place to send in your piece. We're adding more to it over the coming weeks: a simple way to get started, different ways to collaborate at a distance, ideas for using the score, a few tools you might like to try, working together safely, and answers to common questions.\n\n{check in line}\n\n**Monday 1 February**\nFinished pieces are due, sent in from your paired page.\n\n**February**\nWe share the pieces, with a listening party. We'll announce the date and format nearer the time.\n\nKnow someone who might be interested in something like this? Send them [soundmaps.dyski.co]({site}) or share our [Instagram post](https://www.instagram.com/p/DgxEUUWIjoq/).\n\nIf you can no longer take part, you can [leave at any time]({leave link}).\n\nThanks,\nDion", ''],
  ['questions reminder', 'Once, on the "questions reminder" date in Settings. Only people who were sent the questions and haven\'t answered', "Four quick questions before you're paired",
    "Hello {name},\n\nSign ups for Sound Maps | Duets close on Sunday 3 January, and we pair everyone on Monday 4 January.\n\nAnswer four quick questions first to help us find you a partner. It takes two minutes.\n[Answer the questions]({questions link}){china line}\n\nIf you don't, we'll surprise you with a partner.\n\nIf you can no longer take part, you can [leave at any time]({leave link}).\n\nThanks,\nDion", ''],
  ['closed', 'When neither person answers the week one check in within 3 days. Both people', "Your Duet has closed",
    "Hello {name},\n\nWe didn't hear from either of you at the check in, so we've closed your Duet with {partner}.\n\nIf you're still working on it, you can still send your piece in from your score page: {score link}\n\nIf you'd like to take part with someone new, reply to this email and we'll pair you.\n\nAll the best,\nDion", ''],
  ['album', 'Only once you put a date in the "send on" column (when the album is live). Everyone whose piece is on it', "The Sound Maps | Duets album is out",
    "Hello {name},\n\nThe Sound Maps | Duets album is out, and your piece with {partner}, \"{title}\", is on it:\n{album link}\n\nIt's free to download, or you can pay what you like. Every penny goes to Dyski Access CIC to fund free places on music residencies for people who otherwise couldn't come.\n\nPlease share it, and your line on the map: {site}\n\nThank you for taking part. For news of residencies, open calls and funded places, join the Dyski mailing list: {mailing list}\n\nDion\nDyski", '']
];

let SETTINGS_CACHE = null;
function S(key) {
  if (!SETTINGS_CACHE) {
    SETTINGS_CACHE = {};
    DEFAULT_SETTINGS.forEach(r => SETTINGS_CACHE[r[0]] = r[1]);
    const sh = SpreadsheetApp.getActive().getSheetByName('Settings');
    if (sh) sh.getDataRange().getValues().slice(1).forEach(r => { if (r[0]) SETTINGS_CACHE[String(r[0]).trim()] = r[1]; });
  }
  const v = SETTINGS_CACHE[key];
  return v instanceof Date ? Utilities.formatDate(v, 'GMT', 'yyyy-MM-dd') : v;
}

/* earlier default wordings: a row still holding one of these exactly is brought up to date by Set up the sheet */
const PREVIOUS_EMAILS = {
  "late": ["Hello {name},\n\nYour deadline has passed and we haven't had your piece with {partner} yet. If you're nearly there, just reply and tell us when to expect it. If it's not going to happen, that's fine too.\n\n{score link}\n\nDion\nDyski"],
  "reminder": ["Hello {name},\n\nA reminder that your piece with {partner} is due {due}. Send it in from your score page:\n{score link}\n\nIf you need a few more days, just reply.\n\nDion\nDyski"],
  "halfway": ["Hello {name},\n\nYou're halfway through. A few things that help:\n\nKeep it simple. A short piece you both like beats a long one you don't finish.\nSwap files early, even rough ones.\nYou don't have to use everything on the score.\n\nSend your piece in from your score page by {due}:\n{score link}\n\nDion\nDyski"],
  "new partner": ["Hello {name},\n\nYou've been paired with someone new: {partner} in {partner place} ({partner email}).\n\nHere's your new score:\n{score link}\n\nYou have until {due}. If you need a few more days, just reply.\n\nIf you can no longer take part, you can leave here: {leave link}\n\nDion\nDyski", "Hello {name},\n\nYou've been paired with someone new: {partner} in {partner place} ({partner email}).\n\nHere's your new score:\n{score link}\n\nYou now have until {due}. If you need a few more days, just reply.\n\nIf you can no longer take part, you can leave here: {leave link}\n\nDion\nDyski"],
  "checkin": ["Hello {name},\n\nA quick check in on your piece with {partner}. Click whichever fits:\n\nWe're in touch and working on it:\n{ok link}\n\nI haven't heard from {partner}:\n{silent link}\n\nIf your partner has gone quiet we'll pair you with someone new. Your piece is due {due}.\n\nIf you can't carry on, you can leave here: {leave link}\n\nDion\nDyski", "Hello {name},\n\nA quick check in on your piece with {partner}. Click whichever fits:\n\nWe're in touch and working on it:\n{ok link}\n\nI haven't heard from {partner}:\n{silent link}\n\nIf your partner has gone quiet we'll pair you with someone new. Your piece is due {due}.\n\nDion\nDyski"],
  "received": ["Hello {name},\n\nThanks, we've got \"{title}\" from you and {partner}.\n\nYour two places will be joined by a line on the map soon. In February we share the pieces, with a listening party, and we'll send you the details.\n\nIf you'd like to make music with people in person, the residency is here:\n{residency link}\n\nDion\nDyski", "Hello {name},\n\nThanks, we've got \"{title}\" from you and {partner}.\n\nYour two places will be joined by a line on the map soon. In February every piece comes together on the Sound Maps | Duets album, with a listening party. We'll send you the link.\n\nIf you'd like to make music with people in person, the residency is here:\n{residency link}\n\nDion\nDyski"],
  "score": ["Hello {name},\n\nYou've been paired with {partner} in {partner place} ({partner email}).\n\nHere's your score:\n{score link}\n\nOnly the two of you can see that page.\n\nGet in touch with each other however suits you both: email, messages or a video call. You may be a few hours apart, so agree when you'll each reply. Before you make anything, talk through the score. How do you each read it, and who does what? Then agree a rough plan: how long the piece will be, how you'll swap files, and when you want to finish.\n\nThe score is a starting point, not a rule. Print it, cut it up, draw on it, collage it, add to it or ignore parts of it. If you change it, keep a photo.\n\nSome notes on working together: {site}notes.html\n\nSend the finished piece in from the same page by {due}. Your two places will be joined by a line on the map, and in February we share the pieces, with a listening party.\n\nIf you can no longer take part, you can leave here and we'll pair {partner} with someone new: {leave link}\n\nDion\nDyski", "Hello {name},\n\nYou've been paired with {partner} in {partner place} ({partner email}).\n\nHere's your score:\n{score link}\n\nOnly the two of you can see that page.\n\nGet in touch with each other however suits you both: email, messages or a video call. You may be a few hours apart, so agree when you'll each reply. Before you make anything, talk through the score. How do you each read it, and who does what? Then agree a rough plan: how long the piece will be, how you'll swap files, and when you want to finish.\n\nThe score is a starting point, not a rule. Print it, cut it up, draw on it, collage it, add to it or ignore parts of it. If you change it, keep a photo.\n\nSome notes on working well together: {site}notes.html\n\nSend the finished piece in from the same page by {due}. Your two places will be joined by a line on the map, and in February every piece comes together on the Sound Maps | Duets album, with a listening party.\n\nIf you can no longer take part, you can leave here and we'll pair {partner} with someone new: {leave link}\n\nDion\nDyski", "Hello {name},\n\nYou've been paired with {partner} in {partner place} ({partner email}).\n\nHere's your score:\n{score link}\n\nOnly the two of you can see that page.\n\nGet in touch with each other however suits you both: email, messages or a video call. You may be a few hours apart, so agree when you'll each reply. Before you make anything, talk through the score. How do you each read it, and who does what? Then agree a rough plan: how long the piece will be, how you'll swap files, and when you want to finish.\n\nThe score is a starting point, not a rule. Print it, cut it up, draw on it, collage it, add to it or ignore parts of it. If you change it, keep a photo.\n\nSome notes on working well together: {site}notes.html\n\nSend the finished piece in from the same page by {due}. Your two places will be joined by a line on the map, and in February every piece comes together on the Sound Maps | Duets album, with a listening party.\n\nDion\nDyski", "Hello {name},\n\nYou've been paired with {partner} in {partner place} ({partner email}).\n\nHere's your score:\n{score link}\n\nOnly the two of you can see that page.\n\nGet in touch with each other however suits you both: email, messages or a video call. You may be a few hours apart, so agree when you'll each reply. Before you make anything, talk through the score. How do you each read it, and who does what? Then agree a rough plan: how long the piece will be, how you'll swap files, and when you want to finish.\n\nThe score is a starting point, not a rule. Print it, cut it up, draw on it, collage it, add to it or ignore parts of it. However you use it, if you change it, keep a photo.\n\nSome notes on working well together: {site}notes.html\n\nSend the finished piece in from the same page by {due}. Your two places will be joined by a line on the map, and in February every piece comes together on the Sound Maps | Duets album, with a listening party.\n\nDion\nDyski"],
  "album": ["Hello {name},\n\nThe Sound Maps | Duets album is out, with your piece \"{title}\" with {partner} on it:\n{album link}\n\nIt's a free download. Anyone who wants to can pay what they like, and every penny goes to Dyski Access CIC to fund free places on music residencies for people who otherwise couldn't come.\n\nPlease share it, and your line on the map: {site}\n\nThank you for taking part. For news of residencies, open calls and funded places, join the Dyski mailing list: {mailing list}\n\nDion\nDyski"],
  "standby": ["Hello {name},\n\nThere was an odd number of people this week, so you haven't got a partner yet. You'll be first in line next Monday, and we'll send your score then.\n\nDion\nDyski"],
  "quiet partner": ["Hello {name},\n\nWe didn't hear back from you this week, so we've paired {partner} with someone new.\n\nIf you'd still like to take part, just reply and we'll find you a partner.\n\nDion\nDyski"],
  "signup": ["Hello {name},\n\nThanks for signing up to Sound Maps | Duets from {place}.\n\nThe first pairs go out on {first pairing text}. You'll get an email with the name of the person you've been paired with and a link to your score, and then the month of January to make a piece together, whether that takes a few hours, a day or the whole month.\n\nWhile you wait, have a look at how to read a graphic score: {site}#about\nAnd some notes on working well together: {site}notes.html\n\nKnow someone who'd be good at this? Send them {site}\n\nDion\nDyski"],
  "invite": ["Hello {friend},\n\n{inviter} has been on a Dyski residency, and would like to make a piece of music with you for Sound Maps | Duets.\n\n{note}Sound Maps | Duets pairs two people in two places. You both get one graphic score, drawn from maps of both your places, and make a piece from it together, at a distance, some time in January. It can take as little or as much time as you like. In February we share the pieces, with a listening party. It's free, and you don't need to read music or have released anything before.\n\nTo say yes, add your place here and your shared score is made straight away:\n{invite link}\n\nGot a question for {inviter first}? Reply to this email and it goes straight to them. If you'd rather not take part, you don't need to do anything, and we won't email you again.\n\nDion\nDyski", "Hello {friend},\n\n{inviter} has been on a Dyski residency, and would like to make a piece of music with you for Sound Maps | Duets.\n\n{note}Sound Maps | Duets pairs two people in two places. You both get one graphic score, drawn from maps of both your places, and make a piece from it together, at a distance, some time in January. It can take as little or as much time as you like. In February every finished piece comes together as an album on Bandcamp, with a listening party. It's free, and you don't need to read music or have released anything before.\n\nTo say yes, add your place here and your shared score is made straight away:\n{invite link}\n\nGot a question for {inviter first}? Reply to this email and it goes straight to them. If you'd rather not take part, you don't need to do anything, and we won't email you again.\n\nDion\nDyski", "Hello {friend},\n\n{inviter} has been on a Dyski residency, and would like to make a piece of music with you for Sound Maps | Duets.\n\n{note}Sound Maps | Duets pairs two people in two places. You both get one graphic score, drawn from maps of both your places, and make a piece from it together, at a distance, some time in January. It might take a few hours, a day, or the whole month, whatever suits you both. In February every finished piece comes together as an album on Bandcamp, with a listening party. It's free, and you don't need to read music or have released anything before.\n\nTo say yes, add your place here and your shared score is made straight away:\n{invite link}\n\nIf you'd like to ask {inviter first} anything, just reply to this email and it will go to them. If it's not for you, there's no need to reply.\n\nDion\nDyski"],
  "friend invite": ["Hello {friend},\n\n{inviter} has signed up to Sound Maps | Duets, and would like to make a piece of music with you.\n\n{note}Sound Maps | Duets pairs two people in two places. You both get one graphic score, drawn from maps of both your places, and make a piece from it together, at a distance, some time in January. It can take as little or as much time as you like. In February we share the pieces, with a listening party. It's free, and you don't need to read music or have released anything before.\n\nTo say yes, add your place here and your shared score is made straight away:\n{invite link}\n\nGot a question for {inviter first}? Reply to this email and it goes straight to them. If you'd rather not take part, you don't need to do anything, and we won't email you again.\n\nDion\nDyski", "Hello {friend},\n\n{inviter} has signed up to Sound Maps | Duets, and would like to make a piece of music with you.\n\n{note}Sound Maps | Duets pairs two people in two places. You both get one graphic score, drawn from maps of both your places, and make a piece from it together, at a distance, some time in January. It can take as little or as much time as you like. In February every finished piece comes together as an album on Bandcamp, with a listening party. It's free, and you don't need to read music or have released anything before.\n\nTo say yes, add your place here and your shared score is made straight away:\n{invite link}\n\nGot a question for {inviter first}? Reply to this email and it goes straight to them. If you'd rather not take part, you don't need to do anything, and we won't email you again.\n\nDion\nDyski", "Hello {friend},\n\n{inviter} has signed up to Sound Maps | Duets, and would like to make a piece of music with you.\n\n{note}Sound Maps | Duets pairs two people in two places. You both get one graphic score, drawn from maps of both your places, and make a piece from it together, at a distance, some time in January. It might take a few hours, a day, or the whole month, whatever suits you both. In February every finished piece comes together as an album on Bandcamp, with a listening party. It's free, and you don't need to read music or have released anything before.\n\nTo say yes, add your place here and your shared score is made straight away:\n{invite link}\n\nIf you'd like to ask {inviter first} anything, just reply to this email and it will go to them. If it's not for you, there's no need to reply, and you won't hear from us again.\n\nDion\nDyski"]
};

function emailRows_() {
  const sh = SpreadsheetApp.getActive().getSheetByName('Emails');
  const out = {};
  DEFAULT_EMAILS.forEach(r => out[r[0]] = { subject: r[2], body: r[3], sendOn: r[4], sent: '', row: 0 });
  if (sh) sh.getDataRange().getValues().forEach((r, i) => {
    if (i === 0 || !r[0]) return;
    out[String(r[0]).trim()] = { subject: r[2], body: r[3], sendOn: r[4], sent: r[5], row: i + 1 };
  });
  return out;
}

function fill_(text, v) {
  return String(text || '').replace(/\{([a-z ]+)\}/g, (m, k) => {
    if (v[k] !== undefined && v[k] !== null) return String(v[k]);
    const s = S(k);
    return s !== undefined ? String(s) : m;
  });
}

/* invitations go out with an HTML version too: the project name in bold, linking to the site, and every link clickable */
const HTML_EMAILS = ['signup', 'invite', 'friend invite', 'questions', 'questions paired', 'questions invited', 'questions reminder'];
function html_(text, plainName) {
  const esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  /* [words](link) becomes a link on the words; any other address is linked as it is; **words** are bold */
  const links = [];
  let h = esc(text).replace(/\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/g, (m, w, u) => { links.push('<a href="' + u + '">' + w + '</a>'); return '\u0000' + (links.length - 1) + '\u0000'; });
  h = h.replace(/https?:\/\/[^\s<\u0000]+/g, u => '<a href="' + u + '">' + u + '</a>');
  h = h.replace(/\u0000(\d+)\u0000/g, (m, i) => links[Number(i)]).replace(/\*\*([^*\n]+)\*\*/g, '<b>$1</b>');
  if (!plainName) h = h.replace(/Sound Maps \| Duets/g, '<b><a href="' + S('site') + '">Sound Maps | Duets</a></b>');
  return '<div style="font-family:Arial,Helvetica,sans-serif;font-size:15px;line-height:1.5">' +
    h.split(/\n{2,}/).map(p => '<p>' + p.replace(/\n/g, '<br>') + '</p>').join('') + '</div>';
}

/* the plain text copy: bold marks dropped, and [words](link) written out as "words: link" */
function plain_(text) {
  return String(text).replace(/\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/g, (m, w, u) => u.replace(/^https?:\/\/|\/$/g, '') === w ? u : w + ' (' + u + ')').replace(/\*\*([^*\n]+)\*\*/g, '$1');
}

/* send the email called `key` to one person, filling in their details */
function send_(key, to, vars, from) {
  const t = emailRows_()[key];
  if (!t || !to) return;
  /* `from` can give a sender name and reply address, so an invitation shows who it's from and replies go to them */
  const marked = fill_(t.body, vars).replace(/\n{3,}/g, '\n\n'), body = plain_(marked), msg = { to: to, name: (from && from.name) || S('from name'), replyTo: (from && from.replyTo) || S('reply to'),
    subject: fill_(t.subject, vars), body: body };
  if (HTML_EMAILS.indexOf(key) >= 0) msg.htmlBody = html_(marked, key === 'signup');
  MailApp.sendEmail(msg);
}

const PEOPLE_HEADERS = ['id', 'signed up', 'name', 'email', 'place', 'lat', 'lon', 'status', 'pair id', 'notes', 'wants', 'collabs', 'emails sent', 'student', 'studies at', 'why taking part', 'website or social', 'heard via', 'country', 'mailing list', '18 or over',
  'alumni', 'pair with', 'invited by'];
/* invitations Dyski alumni send to a friend from their private alumni page */
const INVITES_HEADERS = ['id', 'sent', 'from id', 'from name', 'from place', 'friend name', 'friend email', 'token', 'status', 'answered', 'pair id', 'note', 'asked'];
const PAIRS_HEADERS = ['id', 'issued', 'first id', 'second id', 'first name', 'first place', 'second name', 'second place',
  'token', 'status', 'emailed', 'track title', 'download link', 'message', 'submitted', 'bandcamp embed', 'audio url', 'published',
  'check in sent', 'first check', 'second check', 'reminded', 'replaces', 'late sent', 'reflection', 'quote ok', 'halfway sent'];

/* ---------- menu ---------- */

function onOpen() {
  SpreadsheetApp.getUi().createMenu('Sound Maps')
    .addItem('Set up the sheet', 'setUp')
    .addItem('Fill in countries for the map count', 'fillCountries')
    .addSeparator()
    .addItem('Pair everyone waiting', 'pairEveryoneWaiting')
    .addItem('Check proposed pairs', 'checkProposedPairs')
    .addItem('Approve proposed pairs', 'approveProposedPairs')
    .addItem('Pair the two selected people', 'pairSelected')
    .addItem('Email pairs not yet emailed', 'emailNewPairs')
    .addSeparator()
    .addItem('Send the pairing questions to everyone', 'startQuestionsMailing')
    .addSeparator()
    .addItem('Turn on automatic emails', 'turnOnAutomation')
    .addItem('Run the morning emails now', 'dailyCheck')
    .addItem('Check the sheet now', 'sheetCheckNow')
    .addItem('Send me a test of every email', 'testEmails')
    .addSeparator()
    .addItem('Publish selected pair', 'publishSelected')
    .addToUi();
}

/* creates any missing tabs and columns, and fills in default settings and emails. Never overwrites your edits. */
function setUp() {
  const ss = SpreadsheetApp.getActive();
  [['People', PEOPLE_HEADERS], ['Pairs', PAIRS_HEADERS], ['Invites', INVITES_HEADERS]].forEach(([name, headers]) => {
    let sh = ss.getSheetByName(name);
    if (!sh) sh = ss.insertSheet(name);
    sh.getRange(1, 1, 1, headers.length).setValues([headers]).setFontWeight('bold');
    sh.setFrozenRows(1);
  });
  let st = ss.getSheetByName('Settings');
  if (!st) {
    st = ss.insertSheet('Settings');
    st.getRange(1, 1, 1, 3).setValues([['setting', 'value', 'what it does']]).setFontWeight('bold');
    st.setFrozenRows(1);
  }
  /* keep values as plain text, so Google doesn't turn "January 2027" into a date */
  st.getRange('B:B').setNumberFormat('@');
  /* settings and emails that are no longer used (open calls, weekly pairing) are taken out */
  for (let i = st.getLastRow(); i >= 2; i--) if (OLD_SETTINGS.indexOf(String(st.getRange(i, 1).getValue()).trim()) >= 0) st.deleteRow(i);
  const cur = st.getDataRange().getValues(), haveS = cur.map(r => String(r[0]).trim());
  cur.forEach((r, i) => {
    const d = DEFAULT_SETTINGS.find(x => x[0] === String(r[0]).trim());
    if (d && r[1] instanceof Date) st.getRange(i + 1, 2).setValue(d[0] === 'due date' ? Utilities.formatDate(r[1], 'GMT', 'yyyy-MM-dd') : String(d[1]));
  });
  DEFAULT_SETTINGS.filter(r => haveS.indexOf(r[0]) < 0).forEach(r => st.appendRow([r[0], String(r[1]), r[2]]));
  st.setColumnWidth(1, 170); st.setColumnWidth(2, 280); st.setColumnWidth(3, 480);
  let em = ss.getSheetByName('Emails');
  if (!em) {
    em = ss.insertSheet('Emails');
    em.getRange(1, 1, 1, 6).setValues([['email', 'who gets it, and when', 'subject', 'text', 'send on', 'sent']]).setFontWeight('bold');
    em.setFrozenRows(1);
  }
  for (let i = em.getLastRow(); i >= 2; i--) if (OLD_EMAILS.indexOf(String(em.getRange(i, 1).getValue()).trim()) >= 0) em.deleteRow(i);
  /* setting descriptions follow the current wording */
  st.getDataRange().getValues().forEach((r, i) => { const d = DEFAULT_SETTINGS.find(x => x[0] === String(r[0]).trim()); if (d && String(r[2]) !== d[2]) st.getRange(i + 1, 3).setValue(d[2]); });
  /* the "who gets it, and when" column follows the current dates */
  em.getDataRange().getValues().forEach((r, i) => { const d = DEFAULT_EMAILS.find(x => x[0] === String(r[0]).trim()); if (d && String(r[1]) !== d[1]) em.getRange(i + 1, 2).setValue(d[1]); });
  /* launch changes (30 November 2026): sign ups close on 3 January, no open calls mentioned, and the score line in the score email.
     Each change only touches the exact old wording, so anything edited by hand is left alone */
  const LINE = "The score is a starting point, not a rule. Print it, cut it up, draw on it, collage it, add to it or ignore parts of it. If you change it, keep a photo.";
  em.getDataRange().getValues().forEach((r, i) => {
    const k = String(r[0]).trim();
    let txt = String(r[3]), was = txt;
    if (k === 'signup') txt = txt.replace("\n\nOnce a month there's an open call for everyone taking part: {calls}. We'll send the link nearer the time.", '');
    if (k === 'score') {
      txt = txt.replace('\n\nThe monthly open calls for everyone taking part are on {calls}.', '');
      if (txt.indexOf('starting point, not a rule') < 0) txt = txt.replace('and when you want to finish.', 'and when you want to finish.\n\n' + LINE);
    }
    if (txt !== was) em.getRange(i + 1, 4).setValue(txt);
  });
  st.getDataRange().getValues().forEach((r, i) => {
    const k = String(r[0]).trim(), v = r[1] instanceof Date ? Utilities.formatDate(r[1], 'GMT', 'yyyy-MM-dd') : String(r[1]).trim();
    if (k === 'signups close' && v === '1 January 2027') st.getRange(i + 1, 2).setValue('3 January 2027');
    if (k === 'signups close date' && v === '2027-01-01') st.getRange(i + 1, 2).setValue('2027-01-03');
  });
  /* an email still holding an earlier default wording, word for word, takes the current one; hand edits are left alone */
  em.getDataRange().getValues().forEach((r, i) => {
    const k = String(r[0]).trim(), d = DEFAULT_EMAILS.find(x => x[0] === k);
    if (d && PREVIOUS_EMAILS[k] && PREVIOUS_EMAILS[k].indexOf(String(r[3])) >= 0 && String(r[3]) !== d[3]) em.getRange(i + 1, 4).setValue(d[3]);
  });
  const haveE = em.getDataRange().getValues().map(r => String(r[0]).trim());
  DEFAULT_EMAILS.filter(r => haveE.indexOf(r[0]) < 0).forEach(r => em.appendRow(r.concat([''])));
  em.setColumnWidth(1, 110); em.setColumnWidth(2, 220); em.setColumnWidth(3, 260); em.setColumnWidth(4, 560); em.setColumnWidth(5, 100);
  em.getRange('D:D').setWrap(true); em.getRange('E:E').setNumberFormat('yyyy-mm-dd');
  const s1 = ss.getSheetByName('Sheet1');
  if (s1 && s1.getLastRow() === 0 && ss.getSheets().length > 1) ss.deleteSheet(s1);
  folder_();
  say_('Sound Maps is set up. Edit the Settings and Emails tabs any time.');
}

/* a message in the Sheet when run from its menu, or in the log when run from the script editor */
function say_(msg) {
  try { SpreadsheetApp.getUi().alert(msg); } catch (e) { Logger.log(msg); }
}

function turnOnAutomation() {
  ScriptApp.getProjectTriggers().filter(t => ['dailyCheck', 'weeklyPairing'].indexOf(t.getHandlerFunction()) >= 0).forEach(t => ScriptApp.deleteTrigger(t));
  ScriptApp.newTrigger('dailyCheck').timeBased().everyDays(1).atHour(9).create();
  ScriptApp.newTrigger('weeklyPairing').timeBased().onWeekDay(ScriptApp.WeekDay.MONDAY).atHour(8).create();
  say_('The morning emails (check ins, re-pairing, scheduled emails, reminders and your daily summary) will now run every day at 9am, and at 8am on the pairing day you get a list of proposed pairs to approve (set "automatic pairing" to no in Settings to do it by hand).');
}

/* sends every email to the admin, filled with made up details, so you can read them as people will */
function testEmails() {
  const v = { name: 'Ellis', place: 'Falmouth', partner: 'Kenji', 'partner place': 'Kyoto', 'partner email': 'kenji@example.com',
    'score link': S('site') + '?t=EXAMPLE', 'ok link': S('site') + '?c=EXAMPLE&w=a&s=ok', 'silent link': S('site') + '?c=EXAMPLE&w=a&s=silent',
    title: 'Low water, high temple', due: 'Sunday 7 February', partners: 'Kenji in Kyoto',
    'questions link': S('site') + 'questions.html?k=EXAMPLE', 'leave link': S('site') + 'leave.html?k=EXAMPLE' };
  const rows = emailRows_();
  Object.keys(rows).forEach(k => MailApp.sendEmail({ to: S('admin email'), name: S('from name'), replyTo: S('reply to'),
    subject: '[TEST ' + k + '] ' + fill_(rows[k].subject, v), body: fill_(rows[k].body, v) }));
  say_('Sent ' + Object.keys(rows).length + ' test emails to ' + S('admin email') + '.');
}

/* ---------- web app ---------- */

function doGet(e) {
  const p = e.parameter || {};
  try {
    if (p.action === 'published') return json_({ pairs: publishedPairs_() });
    if (p.action === 'pair') return json_(pairFor_(p.id, p.t, p.k));
    if (p.action === 'place') return json_(readPlace_(p.key));
    if (p.action === 'map') return json_(mapSummary_());
    if (p.action === 'working') return json_(workingPair_(p.id));
    if (p.action === 'inviteinfo') return json_(inviteInfo_(p.i));
    if (p.action === 'me') return json_(me_(p.k));
    if (p.action === 'emailsignups') { emailSignUpsOn_(); return json_(emailSignUps()); }   /* run the email sign ups now; gives back counts only */
    if (p.action === 'round') return json_({ signupsClose: S('signups close'), weeks: Number(S('weeks per pair')) || 4,
      launch: S('launch'), firstPairs: S('first pairing text'), list: S('mailing list'), open: signupsOpen_() });
    return json_({ ok: true });
  } catch (err) {
    return json_({ error: String(err.message || err) });
  }
}

function doPost(e) {
  let body = {};
  try { body = JSON.parse(e.postData.contents); } catch (err) { return json_({ error: 'Bad request' }); }
  /* answers only touch the person's own row, so they never wait behind the lock: a rush of people answering at once
     used to queue past the wait and get Google's error page */
  if (body.action === 'answers') { try { return json_(answers_(body)); } catch (err) { return json_({ error: String(err.message || err) }); } }
  const lock = LockService.getScriptLock();
  if (!lock.tryLock(28000)) return json_({ error: 'We are busy for a moment. Please try again in a minute.' });
  try {
    if (body.action === 'signup') return json_(signUp_(body));
    if (body.action === 'submit') return json_(submitTrack_(body));
    if (body.action === 'yes') return json_(sayYes_(body));
    if (body.action === 'checkin') return json_(checkIn_(body));
    if (body.action === 'saveplace') return json_(savePlace_(body));
    if (body.action === 'invite') return json_(invite_(body));
    if (body.action === 'newpartner') return json_(newPartner_(body));
    if (body.action === 'leave') return json_(leave_(body));
    return json_({ error: 'Unknown action' });
  } catch (err) {
    return json_({ error: String(err.message || err) });
  } finally {
    lock.releaseLock();
  }
}

function json_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}

/* ---------- sheet helpers ---------- */

function sheet_(name) {
  const sh = SpreadsheetApp.getActive().getSheetByName(name);
  if (!sh) throw new Error('Run Sound Maps > Set up the sheet first');
  return sh;
}

function rows_(name) {
  const sh = sheet_(name), values = sh.getDataRange().getValues(), head = values.shift();
  return values.map((r, i) => {
    const o = { _row: i + 2 };
    head.forEach((h, j) => o[h] = r[j]);
    return o;
  });
}

/* `row` is a record from rows_ (preferred) or a row number. A record is found again by its id at the moment of writing,
   so a row added, deleted or sorted by hand since the sheet was read never makes a write land on someone else's row */
function set_(name, row, header, value) {
  const sh = sheet_(name), head = sh.getRange(1, 1, 1, sh.getLastColumn()).getValues()[0];
  const col = head.indexOf(header);
  if (col < 0) throw new Error('Missing column "' + header + '". Run Sound Maps > Set up the sheet again.');
  sh.getRange(rowNow_(name, sh, head, row), col + 1).setValue(value);
}

function rowNow_(name, sh, head, rec) {
  if (typeof rec !== 'object' || rec === null) return rec;
  const idCol = head.indexOf('id'), id = rec.id;
  if (idCol < 0 || id === undefined || id === '') return rec._row;
  if (rec._row && String(sh.getRange(rec._row, idCol + 1).getValue()) === String(id)) return rec._row;
  const ids = sh.getRange(1, idCol + 1, Math.max(1, sh.getLastRow()), 1).getValues();
  for (let i = 1; i < ids.length; i++) if (String(ids[i][0]) === String(id)) { rec._row = i + 1; return i + 1; }
  throw new Error(name + ' row ' + id + ' has gone from the sheet');
}

function appendRow_(name, obj) {
  const sh = sheet_(name), head = sh.getRange(1, 1, 1, sh.getLastColumn()).getValues()[0];
  sh.appendRow(head.map(h => obj[h] === undefined ? '' : obj[h]));
}

function id_(prefix) {
  return prefix + Utilities.getUuid().replace(/-/g, '').slice(0, 10);
}

function snap_(v) {
  return Math.round(Math.round(v / SNAP_DEGREES) * SNAP_DEGREES * 1000) / 1000;
}

function people_() {
  const byId = {};
  rows_('People').forEach(p => byId[p.id] = p);
  return byId;
}

/* the details used to fill in an email for `me`, working on `pair` with `other` */
function vars_(me, other, pair) {
  const v = { name: me.name, place: me.place };
  if (me.id) { const k = keyOf_(me); v['questions link'] = S('site') + 'questions.html?k=' + k; v['leave link'] = S('site') + 'leave.html?k=' + k; }
  if (other) { v.partner = other.name; v['partner place'] = other.place; v['partner email'] = other.email; v['partner link'] = other['website or social'] || ''; }
  if (pair) {
    /* each person's own key rides on their link, so the page knows who opened it */
    v['score link'] = S('site') + '?t=' + pair.token + (me.id ? '&k=' + keyOf_(me) : '');
    const who = pair['first id'] === me.id ? 'a' : 'b';
    v['ok link'] = S('site') + '?c=' + pair.token + '&w=' + who + '&s=ok';
    v['silent link'] = S('site') + '?c=' + pair.token + '&w=' + who + '&s=silent';
    v.title = pair['track title'] || '';
    v.due = dueText_(pair);
  }
  return v;
}

/* ---------- sign up ---------- */

function signUp_(b) {
  const name = String(b.name || '').trim().slice(0, 60);
  const email = String(b.email || '').trim().toLowerCase().slice(0, 120);
  let place = String(b.place || '').trim().slice(0, 80);
  let lat = Number(b.lat), lon = Number(b.lon);
  const wants = Number(b.collabs) === 2 ? 2 : 1;
  if (!name || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) throw new Error('Please give your name and a valid email');
  if (!place || !isFinite(lat) || !isFinite(lon) || Math.abs(lat) > 85 || Math.abs(lon) > 180) throw new Error('Please choose a location');
  if (!b.consent) throw new Error('Please tick the box to agree');
  if (!b.adult) throw new Error('Sound Maps Duets is for people aged 18 or over');
  /* one row per person: someone already signed up (waiting, paired or on standby) is not added again */
  const alum = alumniId_(b.alumni);
  /* anyone can invite a friend; only Dyski alumni can ask for another alum */
  const choice = alum ? choiceOf_(b.choice) : (String(b.choice) === 'friend' ? 'friend' : '');
  const inv = b.invite ? inviteByToken_(b.invite) : null;
  if (b.invite && !inv) throw new Error('This invitation link is not working. Please check it, or sign up on the main page.');
  /* a friend already invited can say yes whenever they like, until the last pieces are due */
  const lateYes = inv && inv.status === 'sent' && (!dateStr_(S('last pieces due')) || today_() <= dateStr_(S('last pieces due')));
  if (!signupsOpen_() && !lateYes) throw new Error('Sign ups have closed. Thank you for your interest.');
  const existing = rows_('People').find(r => String(r.email).toLowerCase() === email && GONE.indexOf(String(r.status).toLowerCase()) < 0);
  if (existing) {
    /* an alumnus coming back to their page: update their choice, and send any new invitation */
    if (alum) {
      set_('People', existing, 'alumni', alum);
      if (String(existing.status) === 'waiting' || String(existing.status) === 'standby') set_('People', existing, 'pair with', choice);
      if (choice === 'friend') return Object.assign({ ok: true, already: true }, newInvite_(existing, b, true));
    }
    /* anyone already signed up can come back to the sign up page, with the same email, and invite a friend. Their answer to
       "how many pieces" says whether they stay in the 4 January draw too: one = just the friend, two = the friend and someone new */
    if (!alum && !inv && String(b.choice) === 'friend') {
      const done = Number(existing.collabs || 0), max = Number(S('max collabs') || 2);
      const w = Math.max(Number(b.collabs) === 2 ? 2 : 1, done + 1);
      if (w > max) throw new Error('You already have ' + done + ' duets, the most anyone can make.');
      const sent = newInvite_(existing, b, false);
      if (!sent.again) { set_('People', existing, 'wants', w); set_('People', existing, 'pair with', 'friend'); }
      return Object.assign({ ok: true, already: true }, sent);
    }
    if (b.list && String(existing['mailing list']) !== 'added') { set_('People', existing, 'mailing list', 'yes'); fresh_(); listAdd_(rows_('People').find(r => r.id === existing.id)); }
    if (inv) return Object.assign({ ok: true, already: true }, acceptInvite_(inv, existing));
    return { ok: true, already: true };
  }
  /* check the invitation before saving anything, so a refused one leaves nothing half done */
  if (choice === 'friend') inviteCheck_({ id: '', name: name, email: email }, b, !!alum);
  const pid = id_('p');
  /* a pin far from the place they typed is put right before anything is saved or emailed (see the place check below) */
  const fix = placeAtSignUp_(name, place, lat, lon, b.mapName);
  place = fix.place; lat = fix.lat; lon = fix.lon;
  appendRow_('People', {
    'id': pid, 'signed up': new Date(), 'name': name, 'email': email, 'place': place,
    'lat': snap_(lat), 'lon': snap_(lon), 'country': country_(lat, lon), 'status': 'waiting', 'notes': fix.note, 'wants': wants, 'collabs': 0,
    'student': b.student ? 'yes' : '', 'studies at': String(b.study || '').trim().slice(0, 120), 'why taking part': String(b.why || '').trim().slice(0, 300), 'website or social': String(b.social || '').trim().slice(0, 120), 'heard via': String(b.via || '').trim().slice(0, 60),
    'mailing list': b.list ? 'yes' : '', '18 or over': 'yes',
    'alumni': alum, 'pair with': choice, 'invited by': inv ? inv['from id'] : ''
  });
  fresh_();
  const me = rows_('People').find(r => r.id === pid);
  /* someone saying yes to an alumnus's invitation is paired with them straight away, and both get their score */
  let why = {};
  if (inv) {
    const r = acceptInvite_(inv, me);
    if (r.paired) return Object.assign({ ok: true, key: keyOf_(me) }, r);
    why = { reason: r.reason };
  }
  const myKey = keyOf_(me);
  /* once the pairing questions have gone out, new sign ups answer them on the thank you screen, and their sign up email
     carries the link too; before that, they get them in the mailing like everyone else */
  const asking = !!PropertiesService.getScriptProperties().getProperty('questionsStarted');
  if (asking) set_('People', me, 'questions sent', 'at sign up');
  const sv = vars_(me);
  sv['questions line'] = asking ? "\n\nIf you haven't answered the four quick questions yet, they help us find you a partner. You can [answer them or change your answers here](" + sv['questions link'] + ').' : '';
  send_('signup', email, sv);
  if (b.list) listAdd_(me);
  const ask = asking ? { key: myKey } : {};
  if (choice === 'friend') return Object.assign({ ok: true }, ask, why, newInvite_(me, b, !!alum));
  return Object.assign({ ok: true }, ask, why);
}

/* ---------- sign ups by email ----------
   The sign up form can't load in mainland China, so the China page (china.html) asks people to email hello@dyski.co.
   The inbox task reads each email and writes the person's details as a People row with the status "by email" (id "p" plus
   the Gmail message id, name, email, place, country, the date they wrote, 18 or over, mailing list). Every ten minutes this does the rest, exactly
   as the form would: finds the place, gives them their key, puts them in the draw, adds them to the mailing list if
   they asked, and sends their reply. Nobody is emailed twice, because the row changes before the email goes.
     by email        written by the inbox task, waiting for this to run
     asked by email  they have been asked to confirm they are 18 or over. The task sets "by email" again when they do
     check by hand   something is missing or unclear: Dion is emailed once, and the 7am sheet check says so until it is fixed
   Put "AI not confirmed" in the notes of anyone who didn't say their part won't use AI, and the reply asks them. */
const BY_EMAIL = 'by email', ASKED_EMAIL = 'asked by email', CHECK_EMAIL = 'check by hand';
const EMAIL_STATUSES = [BY_EMAIL, ASKED_EMAIL, CHECK_EMAIL];

function emailSignUpsOn_() {
  const props = PropertiesService.getScriptProperties(), today = today_(), was = props.getProperty('emailSignUpsOn');
  if (was === today) return;
  props.setProperty('emailSignUpsOn', today);                         /* looked at once a day, so a lost timer comes back */
  if (!ScriptApp.getProjectTriggers().some(t => t.getHandlerFunction() === 'emailSignUps'))
    ScriptApp.newTrigger('emailSignUps').timeBased().everyMinutes(10).create();
}

function emailSignUps() {
  const out = { added: 0, asked: 0, check: 0, already: 0 };
  const lock = LockService.getScriptLock();
  if (!lock.tryLock(20000)) return out;                                /* the next run picks them up */
  try {
    const started = Date.now();
    rows_('People').filter(p => String(p.status) === BY_EMAIL).forEach(p => {
      if (Date.now() - started > 240000) return;
      try { out[emailSignUp_(p)]++; }
      catch (e) { emailCheck_(p, 'something went wrong (' + String(e.message || e).slice(0, 120) + ')'); out.check++; }
    });
  } finally { lock.releaseLock(); }
  return out;
}

function emailNote_(p, text) { return (p.notes ? String(p.notes) + ' ' : '') + text; }

function emailCheck_(p, why) {
  writeRow_('People', p, { 'status': CHECK_EMAIL, 'notes': emailNote_(p, 'Not in the draw yet: ' + why + '.') });
  MailApp.sendEmail({ to: S('admin email'), name: S('from name'), subject: 'Sound Maps: an email sign up needs a look',
    body: (p.name || 'Someone') + ' (' + (p.email || 'no email') + ') signed up by email but is not in the draw yet: ' + why + '.\n\nThey are on the People tab, row ' + p._row + '. Once the row is right, change their status to "' + BY_EMAIL + '" and they are added and sent their reply within ten minutes.' });
  return 'check';
}

/* where they are: what Maps finds for the place in the country they gave, or the position written in the row */
function emailPlace_(p) {
  const given = p.lat !== '' && p.lon !== '' && isFinite(Number(p.lat)) && isFinite(Number(p.lon)) ? { lat: Number(p.lat), lon: Number(p.lon) } : null;
  const want = String(p.country || '').trim().toLowerCase();
  let found = [];
  try { found = placeSearch_(String(p.place), String(p.country || '')); } catch (e) { console.log('email sign up place: ' + e); }
  found = found.filter(c => c.types.some(t => PLACE_TOWNS.indexOf(t) >= 0) && (!want || String(c.country).toLowerCase() === want));
  if (given) return found.find(c => distKm_(given, c) <= PLACE_MOVE_KM) ? given : (found[0] || given);
  return found[0] || null;
}

function emailSignUp_(p) {
  const name = String(p.name || '').trim().slice(0, 60), email = String(p.email || '').trim().toLowerCase(), place = String(p.place || '').trim();
  if (!name) return emailCheck_(p, 'there is no name');
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return emailCheck_(p, 'the email address does not look right');
  const other = rows_('People').find(r => r.id !== p.id && String(r.email).trim().toLowerCase() === email && GONE.concat(EMAIL_STATUSES).indexOf(String(r.status).toLowerCase()) < 0);
  if (other) { writeRow_('People', p, { 'status': 'removed', 'notes': emailNote_(p, 'Already signed up (' + other.id + '), so this email was not added again.') }); return 'already'; }
  const close = dateStr_(S('signups close date'));
  if (close && (p['signed up'] ? dateStr_(p['signed up']).slice(0, 10) : today_()) > close) return emailCheck_(p, 'they wrote after sign ups closed');
  if (!place) return emailCheck_(p, 'they did not say where they are');
  const v = { name: name, place: place };
  const askAi = /AI not confirmed/i.test(String(p.notes));
  v['ai line'] = askAi ? "\n\nOne thing to confirm: Sound Maps | Duets doesn't use AI in any part of making the piece. Can you tell us that's fine for your part?" : '';
  v['ai line zh'] = askAi ? '\n\n还有一件事请确认：Sound Maps | Duets 的作品在任何环节都不使用AI。你的部分可以做到吗？' : '';
  if (String(p['18 or over']).trim().toLowerCase() !== 'yes') {
    writeRow_('People', p, { 'status': ASKED_EMAIL });
    emailReply_('email adult', p, email, v);
    return 'asked';
  }
  const at = emailPlace_(p);
  if (!at) return emailCheck_(p, 'Maps could not find "' + place + '"' + (p.country ? ' in ' + p.country : ''));
  ensureColumns_('People', ANSWER_COLUMNS);
  const was = new Date(p['signed up']);
  writeRow_('People', p, { 'name': name, 'email': email, 'signed up': isFinite(was.getTime()) && p['signed up'] ? was : new Date(),
    'lat': snap_(at.lat), 'lon': snap_(at.lon), 'country': country_(at.lat, at.lon) || p.country, 'status': 'waiting', 'wants': Number(p.wants) === 2 ? 2 : 1, 'collabs': 0,
    'heard via': p['heard via'] || 'email', 'questions sent': 'at sign up', 'key': p.key || Utilities.getUuid().replace(/-/g, '') });
  fresh_();
  if (String(p['mailing list']).toLowerCase() === 'yes') listAdd_(Object.assign({}, p, { name: name, email: email }));
  emailReply_('email signup', p, email, v);
  return 'added';
}

/* the person is already safely in the sheet, so a reply that can't be sent is Dion's to see, never a reason to lose them */
function emailReply_(key, p, email, v) {
  try { send_(key, email, v); }
  catch (e) {
    MailApp.sendEmail({ to: S('admin email'), name: S('from name'), subject: 'Sound Maps: a reply could not be sent',
      body: v.name + ' (' + email + ') signed up by email and is in the sheet, but their reply could not be sent: ' + String(e.message || e).slice(0, 160) });
  }
}

/* ---------- the place check ----------
   A pin dropped where the map finds no town name leaves only numbers in the place box. If someone then types their
   town after (or instead of) the numbers, the pin can be hundreds of km from the town (Cristina, Florence, Dec 2026:
   the pin was in the sea off Ponza). The name they typed is what they meant, so:
   - at sign up, before the row is saved or the confirmation is sent, a typed town more than PLACE_MOVE_KM from the
     pin moves the pin to that town (the match nearest the pin's country, so Florence never becomes Florence, Alabama);
   - every morning (morningChecks, switched on by the first sign up) the same check runs over everyone on the People tab,
     so rows added by hand, or signed up while the search was down, are put right too. Someone already paired keeps
     their place, because their score has gone out.
   Only towns, districts and postcodes are ever moved to. A far away region, country or anything unclear is never
   guessed at: the row gets a note and the admin is emailed. A failed search never stops a sign up. */
const PLACE_MOVE_KM = 25, PLACE_FLAG_KM = 75;
const PLACE_COORDS = /[-+]?\d{1,3}(?:\.\d+)?\s*°?\s*[NS]?\s*,\s*[-+]?\d{1,3}(?:\.\d+)?\s*°?\s*[EW]?/i;
const PLACE_TOWNS = ['locality', 'postal_town', 'sublocality', 'sublocality_level_1', 'neighborhood', 'administrative_area_level_3', 'administrative_area_level_4', 'postal_code', 'colloquial_area'];

function placeName_(place) {
  return String(place || '').replace(PLACE_COORDS, ' ').replace(/^[\s,;:.\-]+|[\s,;:.\-]+$/g, '').replace(/\s+/g, ' ').trim();
}

/* did the person type the name themselves? The sign up form sends mapName (the name the map gave the pin, empty if
   none); older pages don't, so then numbers left in the box are the sign */
function placeTyped_(place, mapName) {
  const norm = v => String(v || '').trim().toLowerCase();
  if (mapName === undefined || mapName === null) return PLACE_COORDS.test(String(place || ''));
  return norm(place) !== norm(mapName);
}

/* looks the name up on its own and within the pin's country, since many towns share a name (Penryn, Cornwall and Penryn, California) */
function placeSearch_(name, country) {
  const asks = [name];
  if (country && name.toLowerCase().indexOf(String(country).toLowerCase()) < 0) asks.push(name + ', ' + country);
  return [].concat.apply([], asks.map(placeLookup_));
}

let PLACE_PAUSE = 0;   /* the morning check pauses between lookups, because Maps refuses bursts */
function placeLookup_(name) {
  if (PLACE_PAUSE) Utilities.sleep(PLACE_PAUSE);
  const r = Maps.newGeocoder().geocode(name);
  return ((r && r.results) || []).map(x => ({
    lat: Number(x.geometry.location.lat), lon: Number(x.geometry.location.lng), types: x.types || [],
    country: ((x.address_components || []).find(c => (c.types || []).indexOf('country') >= 0) || {}).long_name || ''
  })).filter(c => isFinite(c.lat) && isFinite(c.lon));
}

/* what to do about one place: { place, lat, lon, moved (km), flag (text) }. Never throws */
function placeVerdict_(place, lat, lon, typed, country) {
  const out = { place: place, lat: lat, lon: lon, moved: 0, flag: '' };
  const name = placeName_(place);
  if (!name || !typed) return out;                                     /* a name the map gave is trusted: nothing to look up */
  /* numbers stay in the name until the pin is known to be right, so tomorrow's check can still see what happened */
  const tidy = () => { if (name !== place && PLACE_COORDS.test(place)) out.place = name; };
  let found = [];
  try { found = placeSearch_(name, country); } catch (e) { console.log('place search: ' + e); out.failed = true; return out; }
  if (!found.length) {
    if (typed) out.flag = 'Maps found nothing for "' + name + '"';
    return out;
  }
  const pin = { lat: lat, lon: lon };
  const km = c => distKm_(pin, c);
  const nearest = found.slice().sort((a, b) => km(a) - km(b))[0];
  if (km(nearest) <= PLACE_MOVE_KM) { tidy(); return out; }
  const towns = found.filter(c => c.types.some(t => PLACE_TOWNS.indexOf(t) >= 0));
  const best = typed && (towns.find(c => country && c.country === country) || (towns.length === 1 ? towns[0] : null));
  if (best) { tidy(); out.lat = best.lat; out.lon = best.lon; out.moved = Math.round(km(best)); return out; }
  /* a name the map gave the pin is never queried: many places share a name, so a far match proves nothing */
  if (typed && km(nearest) > PLACE_FLAG_KM) out.flag = 'the pin is ' + Math.round(km(nearest)) + ' km from "' + name + '"' + (nearest.country ? ' (' + nearest.country + ')' : '');
  return out;
}

function placeNote_(v, when) {
  const d = Utilities.formatDate(when || new Date(), 'GMT', 'yyyy-MM-dd');
  if (v.moved) return 'Place moved ' + d + ': the pin was ' + v.moved + ' km from ' + v.place + ', so it was put on ' + v.place + '.';
  if (v.flag) return 'Place check ' + d + ': ' + v.flag + '. Not changed.';
  return '';
}

function placeAtSignUp_(name, place, lat, lon, mapName) {
  const out = { place: place, lat: lat, lon: lon, note: '' };
  try {
    placeCheckOn_();
    const typed = placeTyped_(place, mapName);
    if (mapName !== undefined && mapName !== null && !typed) return out;   /* the name came from the map: nothing to check */
    const v = placeVerdict_(place, lat, lon, typed, country_(lat, lon));
    out.place = v.place; out.lat = v.lat; out.lon = v.lon; out.note = placeNote_(v);
    if (out.note) MailApp.sendEmail({ to: S('admin email'), name: S('from name'), subject: 'Sound Maps place check: ' + name,
      body: name + ' signed up with "' + place + '" at ' + lat + ', ' + lon + '.\n\n' + out.note + '\n\nNothing else to do unless that looks wrong.' });
  } catch (e) { console.log('place check at sign up: ' + e); }
  return out;
}

/* every morning: everyone on the People tab not yet checked in their current place. Each row is checked once per
   place and position, so nothing is reported twice. Run it from the editor any time to check now */
function placeCheck() {
  const props = PropertiesService.getScriptProperties(), started = Date.now(), log = [];
  let stop = false;
  PLACE_PAUSE = 400;
  rows_('People').forEach(p => {
    if (stop || Date.now() - started > 270000) return;                 /* the rest are done tomorrow */
    if (!p.id || GONE.indexOf(String(p.status).toLowerCase()) >= 0 || p.lat === '' || p.lon === '') return;
    const key = 'place2:' + p.id, seen = String(p.place) + '|' + Number(p.lat) + '|' + Number(p.lon);
    if (props.getProperty(key) === seen) return;
    const v = placeVerdict_(String(p.place), Number(p.lat), Number(p.lon), PLACE_COORDS.test(String(p.place)), String(p.country || ''));
    if (v.failed) { stop = true; return; }                             /* the search refused or was down: try again tomorrow */
    const paired = String(p.status) !== 'waiting' || String(p['pair id'] || '').trim() !== '';
    if (v.moved && paired) { v.flag = 'the pin is ' + v.moved + ' km from "' + v.place + '", but they are already paired, so their score stands'; v.moved = 0; }
    const note = placeNote_(v);
    if (v.moved) {
      set_('People', p, 'place', v.place); set_('People', p, 'lat', snap_(v.lat)); set_('People', p, 'lon', snap_(v.lon));
      set_('People', p, 'country', country_(v.lat, v.lon) || p.country);
    } else if (v.place !== p.place && !paired) set_('People', p, 'place', v.place);
    if (note) { set_('People', p, 'notes', (p.notes ? String(p.notes) + ' ' : '') + note); log.push(p.name + ' (People row ' + p._row + ', ' + p.email + '): ' + note); }
    const placeNow = v.moved || (v.place !== p.place && !paired) ? v.place : p.place;
    props.setProperty(key, String(placeNow) + '|' + Number(v.moved ? snap_(v.lat) : p.lat) + '|' + Number(v.moved ? snap_(v.lon) : p.lon));
  });
  PLACE_PAUSE = 0;
  if (log.length) MailApp.sendEmail({ to: S('admin email'), name: S('from name'),
    subject: 'Sound Maps place check: ' + log.length + (log.length === 1 ? ' place' : ' places'),
    body: 'The morning place check found these on the People tab. Moved pins are already put right; anything marked "Not changed" needs your eye.\n\n' + log.join('\n\n') });
  return log;
}

/* switches on the morning place check the first time anyone signs up after this code goes live (tried once a day at most) */
function placeCheckOn_() {
  const props = PropertiesService.getScriptProperties(), today = Utilities.formatDate(new Date(), 'GMT', 'yyyy-MM-dd');
  const was = props.getProperty('placeCheckOn');
  if (was === 'yes' || was === today) return;
  props.setProperty('placeCheckOn', today);
  if (!ScriptApp.getProjectTriggers().some(t => t.getHandlerFunction() === 'morningChecks'))
    ScriptApp.newTrigger('morningChecks').timeBased().everyDays(1).atHour(6).create();
  props.setProperty('placeCheckOn', 'yes');
}

/* ---------- Dyski mailing list ----------
   Someone who ticks the box is added straight to the Dyski mailing list in Kit, tagged "Sound Maps Duets",
   with no confirmation email. It uses the Kit API (Kit's public form holds back sign ups sent from a server),
   so it needs a Kit V4 API key saved in Project Settings > Script Properties as KIT_API_KEY.
   The People sheet then says "added". If Kit could not take them it stays "yes", and running
   addMailingList from the editor tries everyone still on "yes" */
const KIT_API = 'https://api.kit.com/v4', KIT_TAG = 'Sound Maps Duets';
function kit_(key, method, path, body) {
  const o = { method: method, muteHttpExceptions: true, headers: { 'X-Kit-Api-Key': key, Accept: 'application/json' } };
  if (body) { o.contentType = 'application/json'; o.payload = JSON.stringify(body); }
  const res = UrlFetchApp.fetch(KIT_API + path, o);
  let json = {};
  try { json = JSON.parse(res.getContentText()); } catch (e) {}
  return { code: res.getResponseCode(), json: json, text: String(res.getContentText()).slice(0, 300) };
}
function listAdd_(person) {
  if (!person || !person.email) return false;
  const key = PropertiesService.getScriptProperties().getProperty('KIT_API_KEY');
  if (!key) { console.log('mailing list: no KIT_API_KEY saved yet'); return false; }
  try {
    const email = String(person.email).trim().toLowerCase();
    const first = String(person.name || '').trim().split(/\s+/)[0] || '';
    const add = kit_(key, 'post', '/subscribers', { email_address: email, first_name: first, state: 'active' });
    if (add.code < 200 || add.code >= 300) { console.log('mailing list: ' + email + ' not added: ' + add.code + ' ' + add.text); return false; }
    const tags = kit_(key, 'get', '/tags');
    const tag = ((tags.json && tags.json.tags) || []).find(t => t.name === KIT_TAG);
    if (tag) kit_(key, 'post', '/tags/' + tag.id + '/subscribers', { email_address: email });
    set_('People', person, 'mailing list', 'added');
    return true;
  } catch (e) {
    console.log('mailing list: ' + person.email + ' ' + e);
    return false;
  }
}
/* run from the editor: adds everyone who ticked the box and is not on the list yet */
function addMailingList() {
  ScriptApp.requireScopes(ScriptApp.AuthMode.FULL, ['https://www.googleapis.com/auth/script.external_request']);
  listCatchUp_();
}
/* everyone who ticked the box and is not on the list yet; the daily check runs this too */
function listCatchUp_() {
  const todo = rows_('People').filter(r => String(r['mailing list']).toLowerCase() === 'yes');
  let n = 0;
  todo.forEach(r => { if (listAdd_(r)) n++; });
  if (todo.length) console.log('mailing list: ' + n + ' of ' + todo.length + ' added');
  return n;
}

/* ---------- Dyski alumni ----------
   Each alumnus has a private link with a code. Only a short fingerprint of each code is kept here, so the list says nothing on its own */
const ALUMNI_IDS = 'deec51604439e509,ec7bbf4f24023bd8,7356a4a22085943d,36e4db1c5545b136,ab7ea1df23ebef49,ebb16365b6685ca6,59992c58868bb43b,19186aebdac5bcf7,deaa12642c4a1ee7,72212f366c70504d,c48c4b9921ef571b,ce26ddb9b078fa73,c1ce92887693e452,8cad2b288667bed2,9fd45df4faab5e4a,387b8717791768da,9647c9d9720c4f86,60daccfabca96e51,b3dba6bf0e572bb2,2950a836595c1a81,2d14dab70dc35db7,5d5a0d2f79e2d51f,5503511a5e97cf2d,31450babab0322b7,1a6a43c59f47d0b8,ffbc5bcd9ac7bcb9,41f29efe25267649,eea1887f0a63fee3,dd5df9fa9d27f4bf,3abb3ee1cfaabfd1,34aa4a89ed2fe7f5,ee2a6387656e3ff1,984ff12321c1614d,ed3b3c1e97c0786f,1f9eeb7f454eea29,7391a7b20c02105d,f9c722b6132e7809,276b3b6a5456cdb8,e0e8b89bee308c80,b32c46b56560fde7,0b26c33a6eac50ba,86f3bbf364a2761e,2585f6612a4988ce,3aa82940dc0eda73,67ae687fe9a899f6,a524b8733eca6a34,0c279f053070a9ef,a546b10248347f1b,8d2d91b9af418180,b768bcf05af48cc0,e5ed72dcea49534a,24b5daa534ef9b42,2c179a181029a1f1,5495920e2eacac94,cfddc356aaccf340,ebc5047f498aa676,57216f7ae4203b34,d6a5b56ba5eb21f2,5bbb80ed76ad8bb2,afc7d1059bdfc006,2215fa8ae0076da0,f29c7d15143e6683,a9eb52b83a88dafb,f2cf3c07ad37097c,c9ac3cd41365e572,206ed5495d6dfa44,69df903b316175af,5e81646fae5c7f7b,f8b3d9764fcd2040,5d8635087113cef9,613b50fed01b9561,8a4072405f368920,36af2d56e81cd5a0,b33c69343aa8270b,2f108815c616df51,63b0737fda14bcf2,ed894e03fa4abba9,8cd2e14d97d2112c,d96f1f661c5bd47e,9049f8531d99e631,af60ef1baf34d1f8,9724950323ceedd7,15850f677f57f496,20c2496cf70cc671,5066f4192ae334fa,3b682e964ec5f229,3f4541393fe0a0d3,2c120efc34fc2c85,36e2d32913adfa02,d2da9234380c1a97,7759d7746ad5e1b5,25db5834733a6646,2fb1588b849cc22c,090139cd10047454,6dae51442412a313,5c26dcb395114b3d,bc8971728952edf5,4aed1819d828d497,1c0fb2f709620fbf,207522a91627ea5e,4900cd6db812b374,4a7eb62461f370f8,16e307a6bb13ad34,dfe6b712c7a08e80,ee65834cf845c802,ab3bc2250b40a76b,5a6236fc8d5c9fdb,98ff229ab9b632cb,71944d0171fa3e4e,6f60a7955e33be71,0301ae4f8278971d,fd05346954abbcf3,1089674965aeb0b6,1765f9be37a7af09,264ca5827bb5f3d5,ab80b10e4725d72c,8d065bb71c2c93a4,ae779a804fb52d92,a2196e0ac275f6a3,455831296ce18cee,fe57cdf374d9e5ba,0a8c2cde02aca60b,567e5623c5952809,0ca2ae6392edaae2,3ca7a6cf5e954dff,e13493eda09d80b8,ed64af9230922659,b34826111c639164,8fcc2b5bb688a655,154debec32a3ab8c,4fe0f93f94d6f3bf,3b2e8b6c990e1d49,51266e1bb3238fd8,c483db1b8574d0b9,12868de33d3ad712,fa08d0bed5035438,d790f5cf477d9720,24dd661922390f38,29bd0f27f4181b6d,1352db262cee0092,8d2a195e4f917bce,3586b9d6cbe91fb1,ad2db97769a5d42a,103d76271d58462f,893cb8e93cfee9bd,d7a19ca6658233b9,2cd5dba1873c6dcf,02c35f6c01123d5f,fac17a2a83a44cce,85f79893d90cfba6,32590a9c0174691a,5f6c8758a9d4d592,82ad3a4dc5bcffee,88d30cc9fc58a44f,92c0ddf46d53dd08,a1b04fb86a4326c7,1531fea27833cfda,7c0d07e99556e690,cf49e376418a3a53,6d5b2ec86a87f2a6,c3936a72d06c798a,c9495cfd45207cb5,94facb49ecd1eae4,e201545c2d0f4289,a039ee05717c36c4,19564f51f6d88be4,253acccc96d8adb5,134e6fb469b657be,1a22d3a371f9f64e'.split(',');

/* which residencies each alumnus was on, as short fingerprints, so two people from the same residency aren't suggested together.
   Keyed by the alumnus fingerprint; the residency names are hashed too, so this says nothing on its own */
const ALUMNI_RES = {"deec51604439e509":"597e32,36afe5","ec7bbf4f24023bd8":"29617f","7356a4a22085943d":"f42ad4","36e4db1c5545b136":"ec5dc4","ab7ea1df23ebef49":"36afe5","ebb16365b6685ca6":"5b03d9,f42ad4,ee7d46,eee826,9affdf,477675","59992c58868bb43b":"5b03d9","19186aebdac5bcf7":"f42ad4,8b95d0","deaa12642c4a1ee7":"9d1b6b","c48c4b9921ef571b":"36afe5","ce26ddb9b078fa73":"5b03d9","c1ce92887693e452":"9d1b6b","8cad2b288667bed2":"eee826","9fd45df4faab5e4a":"ec5dc4","387b8717791768da":"6dbfdf,29617f","9647c9d9720c4f86":"eee826","60daccfabca96e51":"29617f","b3dba6bf0e572bb2":"dfe912","2950a836595c1a81":"466512","2d14dab70dc35db7":"6dbfdf","5d5a0d2f79e2d51f":"477675","5503511a5e97cf2d":"9affdf","31450babab0322b7":"477675","1a6a43c59f47d0b8":"dfe912","ffbc5bcd9ac7bcb9":"eee826","41f29efe25267649":"5b03d9,4adaf7,9affdf,477675","eea1887f0a63fee3":"dfe912","dd5df9fa9d27f4bf":"597e32","3abb3ee1cfaabfd1":"eee826","34aa4a89ed2fe7f5":"597e32","ee2a6387656e3ff1":"f42ad4","984ff12321c1614d":"8b95d0","ed3b3c1e97c0786f":"9affdf","1f9eeb7f454eea29":"36afe5","7391a7b20c02105d":"ec5dc4,6dbfdf","f9c722b6132e7809":"36afe5","276b3b6a5456cdb8":"477675","e0e8b89bee308c80":"477675","b32c46b56560fde7":"5b03d9,4adaf7,eee826,ec5dc4","0b26c33a6eac50ba":"f42ad4","86f3bbf364a2761e":"ee7d46","2585f6612a4988ce":"98cdc2","3aa82940dc0eda73":"9d1b6b","67ae687fe9a899f6":"5b03d9","a524b8733eca6a34":"466512,477675","0c279f053070a9ef":"98cdc2","a546b10248347f1b":"98cdc2","8d2d91b9af418180":"4adaf7","b768bcf05af48cc0":"eee826","e5ed72dcea49534a":"36afe5","24b5daa534ef9b42":"ee7d46","2c179a181029a1f1":"4adaf7","5495920e2eacac94":"466512","cfddc356aaccf340":"9d1b6b","ebc5047f498aa676":"ee7d46","57216f7ae4203b34":"f42ad4","d6a5b56ba5eb21f2":"9d1b6b","5bbb80ed76ad8bb2":"477675","afc7d1059bdfc006":"ee7d46","2215fa8ae0076da0":"9affdf","f29c7d15143e6683":"f42ad4,8b95d0","a9eb52b83a88dafb":"ec5dc4","c9ac3cd41365e572":"477675","206ed5495d6dfa44":"98cdc2","69df903b316175af":"466512","5e81646fae5c7f7b":"466512","f8b3d9764fcd2040":"466512","5d8635087113cef9":"29617f","613b50fed01b9561":"5b03d9,eee826,ec5dc4,6dbfdf,29617f","8a4072405f368920":"dfe912","36af2d56e81cd5a0":"eee826","b33c69343aa8270b":"eee826","2f108815c616df51":"8b95d0","63b0737fda14bcf2":"5b03d9","ed894e03fa4abba9":"477675","8cd2e14d97d2112c":"5b03d9","d96f1f661c5bd47e":"29617f","9049f8531d99e631":"9d1b6b","af60ef1baf34d1f8":"f42ad4,9affdf","9724950323ceedd7":"eee826","15850f677f57f496":"dfe912","20c2496cf70cc671":"466512","5066f4192ae334fa":"8b95d0","3b682e964ec5f229":"9d1b6b","3f4541393fe0a0d3":"98cdc2","2c120efc34fc2c85":"466512","36e2d32913adfa02":"466512","d2da9234380c1a97":"466512","7759d7746ad5e1b5":"eee826","25db5834733a6646":"466512","2fb1588b849cc22c":"477675","090139cd10047454":"597e32","6dae51442412a313":"597e32","5c26dcb395114b3d":"477675","bc8971728952edf5":"ee7d46","4aed1819d828d497":"4adaf7,98cdc2","207522a91627ea5e":"597e32","4900cd6db812b374":"eee826,9affdf","4a7eb62461f370f8":"ee7d46","16e307a6bb13ad34":"477675","dfe6b712c7a08e80":"dfe912","ee65834cf845c802":"9affdf","ab3bc2250b40a76b":"9d1b6b","5a6236fc8d5c9fdb":"466512","98ff229ab9b632cb":"597e32","71944d0171fa3e4e":"eee826","6f60a7955e33be71":"f42ad4","0301ae4f8278971d":"f42ad4","fd05346954abbcf3":"98cdc2","1089674965aeb0b6":"eee826","1765f9be37a7af09":"f42ad4,eee826","264ca5827bb5f3d5":"29617f","ab80b10e4725d72c":"6dbfdf","8d065bb71c2c93a4":"9d1b6b","ae779a804fb52d92":"9d1b6b","a2196e0ac275f6a3":"477675","455831296ce18cee":"4adaf7","fe57cdf374d9e5ba":"ee7d46","0a8c2cde02aca60b":"6dbfdf","567e5623c5952809":"9d1b6b","0ca2ae6392edaae2":"4adaf7,f42ad4,9affdf,477675","e13493eda09d80b8":"5b03d9,eee826","ed64af9230922659":"5b03d9,ee7d46","b34826111c639164":"466512","154debec32a3ab8c":"9affdf","4fe0f93f94d6f3bf":"597e32","3b2e8b6c990e1d49":"29617f","12868de33d3ad712":"9d1b6b","fa08d0bed5035438":"ec5dc4","d790f5cf477d9720":"ee7d46","24dd661922390f38":"eee826","29bd0f27f4181b6d":"4adaf7","1352db262cee0092":"f42ad4","8d2a195e4f917bce":"5b03d9,98cdc2","3586b9d6cbe91fb1":"36afe5","ad2db97769a5d42a":"477675","103d76271d58462f":"ec5dc4","893cb8e93cfee9bd":"4adaf7","d7a19ca6658233b9":"ec5dc4","2cd5dba1873c6dcf":"98cdc2","02c35f6c01123d5f":"dfe912","fac17a2a83a44cce":"dfe912","85f79893d90cfba6":"dfe912","32590a9c0174691a":"477675","5f6c8758a9d4d592":"dfe912","82ad3a4dc5bcffee":"29617f","88d30cc9fc58a44f":"8b95d0","92c0ddf46d53dd08":"8b95d0","1531fea27833cfda":"36afe5,466512,6dbfdf,9d1b6b,477675","7c0d07e99556e690":"477675","cf49e376418a3a53":"597e32","6d5b2ec86a87f2a6":"597e32,4adaf7,36afe5,8b95d0","c3936a72d06c798a":"8b95d0","c9495cfd45207cb5":"477675","e201545c2d0f4289":"eee826,477675","a039ee05717c36c4":"466512","19564f51f6d88be4":"dfe912","253acccc96d8adb5":"36afe5,6dbfdf,477675","72212f366c70504d":"29617f","f2cf3c07ad37097c":"eee826","1c0fb2f709620fbf":"ec5dc4","3ca7a6cf5e954dff":"4adaf7,ee7d46,9d1b6b","8fcc2b5bb688a655":"eee826,477675","51266e1bb3238fd8":"466512","134e6fb469b657be":"dfe912","a1b04fb86a4326c7":"dfe912","94facb49ecd1eae4":"5b03d9,f42ad4,eee826,466512,477675","1a22d3a371f9f64e":"f42ad4"};
function sameResidency_(x, y) {
  const a = String(ALUMNI_RES[x] || '').split(',').filter(Boolean), b = String(ALUMNI_RES[y] || '').split(',');
  return a.some(r => b.indexOf(r) >= 0);
}

function alumniId_(code) {
  code = String(code || '').trim();
  if (!/^[A-Za-z0-9]{10}$/.test(code)) return '';
  const bytes = Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, 'id|' + code, Utilities.Charset.UTF_8);
  const hex = bytes.map(x => ((x + 256) % 256).toString(16).padStart(2, '0')).join('').slice(0, 16);
  return ALUMNI_IDS.indexOf(hex) >= 0 ? hex : '';
}

/* open: the main draw. alumni: a draw among Dyski alumni first. friend: wait for an invited friend to say yes */
function choiceOf_(c) {
  return ['alumni', 'friend'].indexOf(String(c)) >= 0 ? String(c) : '';
}

function inviteByToken_(token) {
  token = String(token || '').trim();
  if (!token || !SpreadsheetApp.getActive().getSheetByName('Invites')) return null;
  return rows_('Invites').find(r => r.token === token) || null;
}

/* web addresses in a name or a note: invitations go out from Dyski, so they must never carry someone else's links */
const LINKISH = /(https?:\/\/|www\.|\b[a-z0-9-]+\.(com|net|org|io|co|uk|info|biz|xyz|ru|cn|top|online|site|shop|app|me|ly|gl|link|click|example)\b)/i;
function stripLinks_(s) {
  /* drop any word that looks like a web address, whole */
  return String(s || '').split('\n').map(line => line.split(/[ \t]+/).filter(w => !LINKISH.test(w)).join(' ')).join('\n').trim();
}

/* everything that must be true before an invitation goes out. Throws a message the person can act on.
   Returns { again: true } when this person has already invited someone and may not invite another */
function inviteCheck_(me, b, alum) {
  const fname = String(b.friendName || '').trim().slice(0, 60);
  const femail = String(b.friendEmail || '').trim().toLowerCase().slice(0, 120);
  if (!fname || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(femail)) throw new Error("Please give your friend's name and a valid email");
  if (femail === String(me.email).toLowerCase()) throw new Error('That is your own email. Please give your friend\'s');
  if (LINKISH.test(fname) || LINKISH.test(String(me.name)) || /@/.test(fname)) throw new Error('Please give names without web addresses');
  const all = SpreadsheetApp.getActive().getSheetByName('Invites') ? rows_('Invites') : [];
  const wait = Number(S('friend wait days') || 10);
  const mine = me.id ? all.filter(r => r['from id'] === me.id) : [];
  if (mine.filter(r => String(r['friend email']).toLowerCase() === femail && r.status === 'sent').length) return { again: true };
  /* anyone signing up on the main page has one invitation waiting at a time (up to "max collabs" pieces); alumni can send a few more */
  if (!alum && mine.some(r => r.status === 'sent')) return { again: true };
  if (alum && mine.filter(r => days_(r.sent) < 1).length >= 10) throw new Error('That is a lot of invitations for one day. Please try again tomorrow.');
  if (all.some(r => String(r['friend email']).toLowerCase() === femail && r.status === 'sent' && r['from id'] !== me.id && days_(r.sent) < wait))
    throw new Error('Someone has already invited that person. Please invite someone else, or choose to be paired with someone new.');
  if (all.filter(r => days_(r.sent) < 1).length >= Number(S('invites per day') || 100))
    throw new Error('Invitations are paused for today. Please try again tomorrow, or choose to be paired with someone new.');
  return { again: false };
}

/* someone invites a friend: one email, and nothing kept beyond the invitation itself */
function newInvite_(me, b, alum) {
  if (inviteCheck_(me, b, alum).again) return { invited: true, again: true };
  const fname = String(b.friendName || '').trim().slice(0, 60);
  const femail = String(b.friendEmail || '').trim().toLowerCase().slice(0, 120);
  const token = Utilities.getUuid().replace(/-/g, '');
  const raw = String(b.friendNote || b.note || '').replace(/\r/g, '');
  const note = (alum ? raw.trim() : stripLinks_(raw)).slice(0, alum ? 800 : 300).trim();
  appendRow_('Invites', { 'id': id_('i'), 'sent': new Date(), 'from id': me.id, 'from name': me.name, 'from place': me.place,
    'friend name': fname, 'friend email': femail, 'token': token, 'status': 'sent', 'note': note });
  const inviterFirst = String(me.name).trim().split(/\s+/)[0];
  send_(alum ? 'invite' : 'friend invite', femail, { friend: fname, inviter: me.name, 'inviter first': inviterFirst,
    note: note ? inviterFirst + ' wrote:\n\n' + note + '\n\n' : '', 'invite link': S('site') + 'alumni?i=' + token },
    { name: me.name + ' via Dyski', replyTo: me.email });
  return { invited: true };
}

/* what the invitation page shows: who invited them, and where they are (already rounded to about 1 km) */
function inviteInfo_(token) {
  const inv = inviteByToken_(token);
  if (!inv) return { error: 'This invitation link is not working.' };
  const from = rows_('People').find(r => r.id === inv['from id']);
  if (!from) return { error: 'This invitation link is not working.' };
  return { from: from.name, place: from.place, lat: Number(from.lat), lon: Number(from.lon), friend: inv['friend name'], note: inv.note || '', status: inv.status, alumni: !!from.alumni };
}

/* the lines that change between versions of the pairing questions email */
const QLINES = {
  second: link => '**Your Duet with someone new**\nYou also chose a Duet with someone new, so answer four quick questions to help us find you a partner on Monday 4 January. You can leave any question blank.\n[Answer the questions](' + link + ')',
  note: link => 'If there is anything you would like us to know, you can [add a note here](' + link + ').',
  checkDraw: () => '**' + checkInDay_() + "**\nWe check in to see how it's going.",
  checkNew: () => '**' + checkInDay_() + "**\nWe check in on your Duet with someone new to see how it's going.",
  checkIfNew: () => '**' + checkInDay_() + "**\nIf you're paired with someone new, we check in to see how it's going.",
  invitedTwo: link => '**Your Duet with someone new**\nYou also chose a Duet with someone new, so on Monday 4 January you will be paired with someone elsewhere in the world too. Four quick questions help us find you a partner. You can leave any question blank.\n[Answer the questions](' + link + ')',
  invitedOne: (friend, yes, link) => "**While you wait**\nWe won't pair you with anyone else while you wait for " + friend + '. If you would rather be paired with someone new on Monday 4 January instead, [click here](' + yes + ').\n\nIf you do, four quick questions help us find you a partner. You can leave any question blank.\n[Answer the questions](' + link + ')'
};

/* pairs made by someone inviting a friend: they sort themselves out, so they get no check in */
function friendPairIds_() {
  const ids = {};
  if (SpreadsheetApp.getActive().getSheetByName('Invites'))
    rows_('Invites').filter(r => r.status === 'paired' && r['pair id']).forEach(r => { ids[r['pair id']] = true; });
  return ids;
}

/* the day of the first check in, as people read it: "Monday 11 January" */
function checkInDay_() {
  const d = new Date(String(S('first pairing')) + 'T12:00:00Z');
  d.setUTCDate(d.getUTCDate() + Number(S('check in after days') || 7));
  return ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'][d.getUTCDay()] + ' ' + d.getUTCDate() + ' ' +
    ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'][d.getUTCMonth()];
}

/* the friend said yes: pair them with the inviter straight away. Dyski alumni have no cap, so every friend who says yes
   to an alumnus is paired with them. Anyone else is paired if they still have room for a piece; if not, the friend joins the draw.
   `reason` tells the yes page why someone was not paired: used (the link was already answered), full, or gone */
function acceptInvite_(inv, friend) {
  if (inv.status !== 'sent') return { paired: false, reason: 'used' };
  const from = rows_('People').find(r => r.id === inv['from id']);
  set_('Invites', inv, 'answered', new Date());
  const gone = !from || GONE.indexOf(String(from.status).toLowerCase()) >= 0 || from.id === friend.id;
  const full = !gone && !from.alumni && need_(from) < 1;
  if (gone || full) {
    set_('Invites', inv, 'status', 'joined the draw');
    return { paired: false, reason: gone ? 'gone' : 'full' };
  }
  const pid = createPair_(from, friend);
  [from, friend].forEach(p => addPairToPerson_(p.id, pid, true));
  set_('Invites', inv, 'status', 'paired');
  set_('Invites', inv, 'pair id', pid);
  /* the alumnus has their partner now, so other invitations they sent no longer hold them out of the draw */
  set_('People', rows_('People').find(r => r.id === from.id), 'pair with', '');
  emailNewPairs();
  const pair = rows_('Pairs').find(r => r.id === pid);
  return { paired: true, token: pair.token };
}

/* an alumnus already signed up sends another invitation from their page */
function invite_(b) {
  const alum = alumniId_(b.alumni);
  if (!alum) throw new Error('This link is not working. Please use the link in your email.');
  const email = String(b.email || '').trim().toLowerCase();
  const me = rows_('People').find(r => (r.alumni === alum || String(r.email).toLowerCase() === email) && GONE.indexOf(String(r.status).toLowerCase()) < 0);
  if (!me) throw new Error('Please sign up first, then invite a friend.');
  if (String(me.status) === 'waiting' || String(me.status) === 'standby') set_('People', me, 'pair with', 'friend');
  return Object.assign({ ok: true }, newInvite_(me, b, true));
}

/* ---------- a friend who hasn't said yes ----------
   Once an invitation is "friend wait days" old with no yes, the person who sent it gets one email asking whether to pair
   them with someone new instead. Nothing changes unless they click; their link only does that one thing */
function waitKey_(token) {
  const bytes = Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, 'wait|' + token, Utilities.Charset.UTF_8);
  return bytes.map(x => ((x + 256) % 256).toString(16).padStart(2, '0')).join('').slice(0, 24);
}

function friendWaitCheck() {
  if (!SpreadsheetApp.getActive().getSheetByName('Invites')) return 0;
  const wait = Number(S('friend wait days') || 10), byId = people_();
  let n = 0;
  rows_('Invites').filter(r => r.status === 'sent' && !r.asked && r.sent && days_(r.sent) >= wait).forEach(r => {
    const from = byId[r['from id']];
    if (!from || GONE.indexOf(String(from.status).toLowerCase()) >= 0 || from['pair with'] !== 'friend') return;
    send_('friend wait', from.email, { name: from.name, friend: r['friend name'], 'yes link': S('site') + '?n=' + waitKey_(r.token) });
    set_('Invites', r, 'asked', new Date());
    n++;
  });
  return n;
}

function newPartner_(b) {
  const key = String(b.n || '').trim();
  const inv = /^[0-9a-f]{24}$/.test(key) && SpreadsheetApp.getActive().getSheetByName('Invites') ? rows_('Invites').find(r => r.token && waitKey_(r.token) === key) : null;
  if (!inv) throw new Error('This link is not working.');
  const from = rows_('People').find(r => r.id === inv['from id']);
  if (!from || GONE.indexOf(String(from.status).toLowerCase()) >= 0) throw new Error('This link is not working.');
  if (from['pair with'] === 'friend') set_('People', from, 'pair with', '');
  return { ok: true };
}

/* the morning jobs that run every day whether or not the automatic emails are on: the place check and asking inviters */
function morningChecks() {
  try { emailSignUpsOn_(); } catch (e) { console.log('email sign ups timer: ' + e); }
  try { placeCheck(); } catch (e) { console.log('place check: ' + e); }
  try { friendWaitCheck(); } catch (e) { console.log('friend wait: ' + e); }
}

/* the country a spot is in, for the public count of countries. Blank if the lookup fails or the spot is at sea */
function country_(lat, lon) {
  try {
    const r = Maps.newGeocoder().reverseGeocode(Number(lat), Number(lon));
    for (const res of (r && r.results) || []) {
      const c = (res.address_components || []).find(x => (x.types || []).indexOf('country') >= 0);
      if (c) return c.long_name;
    }
  } catch (e) { console.warn('country lookup: ' + e); }
  return '';
}

/* fill the country column for anyone signed up before it existed. Run once from the script editor */
function fillCountries() {
  let n = 0;
  rows_('People').forEach(p => {
    if (p.country || p.lat === '' || p.lon === '') return;
    const c = country_(p.lat, p.lon);
    if (c) { set_('People', p, 'country', c); n++; }
    Utilities.sleep(200);
  });
  fresh_();
  say_('Countries filled in for ' + n + ' ' + (n === 1 ? 'person' : 'people') + '.');
}

/* statuses that mean someone is no longer taking part */
const GONE = ['removed', 'left', 'withdrawn', 'test'];

/* forget the saved copies of the public map and track list, so a change shows on the site straight away */
function fresh_() {
  const c = CacheService.getScriptCache();
  c.remove('mapsummary'); c.remove('published');
}

/* how many more pieces someone can still be paired for */
function need_(p) {
  const max = Number(S('max collabs')) || 2;
  return Math.min(Math.max(1, Number(p.wants) || 1), max) - Number(p.collabs || 0);
}

/* ---------- pairing ---------- */

function distKm_(a, b) {
  const r = d => d * Math.PI / 180;
  const h = Math.sin(r(b.lat - a.lat) / 2) ** 2 + Math.cos(r(a.lat)) * Math.cos(r(b.lat)) * Math.sin(r(b.lon - a.lon) / 2) ** 2;
  return 6371 * 2 * Math.asin(Math.sqrt(h));
}

/* roughly how many hours apart two places are, from their longitude */
function hoursApart_(a, b) {
  const d = Math.abs(Number(a.lon) - Number(b.lon)) / 15;
  return Math.min(d, 24 - d);
}

/* ---------- matching on the answers (agreed with Dion, 21 December 2026) ----------
   Never broken: people who have already worked together, alumni from the same residency, and countries in conflict
   (unless both people have asked, with allow:Country in their pair rule), and students with people who are not
   (unless they are in the same group in their pair rule, or "students together" in Settings is no).
   Wishes, bent only when there is no other way, and then written on the proposed pair for the admin to check:
   a rule from someone's note (the "pair rule" column), no big gaps in experience, similar or different,
   different countries, not too many hours apart, and two contrasting partners for anyone doing two Duets.
   Pair rules, separated by ";": makes:songs  not:electronic  level:pro (releases, works in it or teaches it)  level:notnew  group:name
   from:A|B  north  allow:Country  hold (pair by hand)  doubtful (only ever someone else's second piece)
   from:Thailand|China  north (55 degrees or more)  allow:Russia  hold */
const CAMPS = { 'Electronic music: synths, modular, production': 'electronic', 'Instruments, voice and songs': 'songs and instruments',
  'Composition and scores': 'composition', 'Improvisation and experimental music': 'improvisation',
  'Field recording and found sound': 'field recording', 'Sound art, installation and research': 'sound art' };
const CONFLICTS = [['Russia', 'Ukraine'], ['Israel', 'Lebanon'], ['Israel', 'Iran']];

function camps_(p) { return p._camps || (p._camps = String(p.makes || '').split('|').map(x => CAMPS[x.trim()]).filter(Boolean)); }
function rules_(p) {
  return p._rules || (p._rules = String(p['pair rule'] || '').split(';').map(x => x.trim()).filter(Boolean)
    .map(x => { const i = x.indexOf(':'); return i < 0 ? [x.toLowerCase(), ''] : [x.slice(0, i).trim().toLowerCase(), x.slice(i + 1).trim().toLowerCase()]; }));
}
function rule_(p, k) { return rules_(p).filter(r => r[0] === k).map(r => r[1]); }
function isNew_(p) { const e = String(p.experience || ''); return /new to it/.test(e) && !/my job|research or teach/.test(e); }
function isPro_(p) { const e = String(p.experience || ''); return /my job|research or teach/.test(e) && !/new to it/.test(e); }
function kind_(p) { const t = String(p['partner type'] || ''); return /similar/i.test(t) ? 'similar' : /different/i.test(t) ? 'different' : ''; }
function makesCamp_(p, word) { return camps_(p).some(c => c.indexOf(word) >= 0); }

/* two people who are never proposed together */
function conflict_(a, b) {
  const ca = String(a.country || ''), cb = String(b.country || '');
  return CONFLICTS.some(([x, y]) => ((ca === x && cb === y) || (ca === y && cb === x)) &&
    !(rule_(a, 'allow').indexOf(cb.toLowerCase()) >= 0 && rule_(b, 'allow').indexOf(ca.toLowerCase()) >= 0));
}

/* students are only paired with students (Dion, 1 January 2027), unless two people were put in the same group by hand */
function student_(p) { return String(p.student).toLowerCase() === 'yes' && String(S('students together')).toLowerCase() !== 'no'; }
function sameGroup_(a, b) { return rule_(a, 'group').some(g => rule_(b, 'group').indexOf(g) >= 0); }
function studentSplit_(a, b) { return student_(a) !== student_(b) && !sameGroup_(a, b); }

/* what pairing a with b would bend, as [weight, words]. Words are only shown for weights of 10 or more */
function bends_(a, b) {
  const out = [];
  [[a, b], [b, a]].forEach(([x, y]) => {
    /* a wish about the partner is met if this partner, or a partner they already have, fits */
    const fits = (z, test) => test(z) || (x._with || []).some(test);
    rule_(x, 'makes').forEach(c => { if (!makesCamp_(y, c)) out.push([100, x.name + ' asked for someone who makes ' + c, 'rule']); });
    rule_(x, 'not').forEach(c => { if (makesCamp_(y, c)) out.push([100, x.name + ' asked not to be paired with ' + c, 'rule']); });
    rule_(x, 'level').forEach(l => {
      if (l === 'notnew' ? isNew_(y) : !/release|my job|research or teach/.test(String(y.experience || ''))) out.push([100, x.name + ' asked for someone ' + (l === 'notnew' ? 'with some experience' : 'at a similar level'), 'rule']);
    });
    /* a group is two or more people who asked to be paired together: met once they have one partner in it */
    rule_(x, 'group').forEach(g => { if (!fits(y, z => rule_(z, 'group').indexOf(g) >= 0)) out.push([100, x.name + ' is in the group "' + g + '"', 'rule']); });
    rule_(x, 'from').forEach(list => {
      const want = list.split('|').map(c => c.trim().toLowerCase()).filter(Boolean);
      if (!fits(y, z => want.indexOf(String(z.country || '').toLowerCase()) >= 0)) out.push([100, x.name + ' asked for someone in ' + list.split('|').join(' or '), 'rule']);
    });
    if (rule_(x, 'north').length && !fits(y, z => Number(z.lat) >= 55)) out.push([100, x.name + ' asked for someone in the far north', 'rule']);
    const k = kind_(x);
    if (k && camps_(x).length) {
      if (!camps_(y).length) out.push([3, x.name + ' wanted someone ' + k + ', and ' + y.name + ' didn\'t say what they make', 'wish']);
      else if ((k === 'similar') !== camps_(x).some(c => camps_(y).indexOf(c) >= 0)) out.push([20, x.name + ' wanted someone ' + k, 'wish']);
    }
    /* someone doing two Duets: the second partner is from a different country and makes different things from the first */
    (x._with || []).forEach(o => {
      if (o.country && o.country === y.country) out.push([5, '']);
      if (camps_(o).some(c => camps_(y).indexOf(c) >= 0)) out.push([5, '']);
    });
  });
  /* never proposed by the script, so this only shows when a name is changed by hand */
  if (studentSplit_(a, b)) out.push([1000, (student_(a) ? a : b).name + ' is a student and ' + (student_(a) ? b : a).name + ' isn\'t', 'rule']);
  if ((isNew_(a) && isPro_(b)) || (isNew_(b) && isPro_(a))) out.push([50, 'a big gap in experience']);
  if (a.country && a.country === b.country) {
    /* UK with UK and US with US only when nothing else is possible, or when the two asked for each other (same group) */
    const apart = String(S('keep apart countries') || '').split(',').map(c => c.trim().toLowerCase()).filter(Boolean);
    if (!sameGroup_(a, b)) out.push(apart.indexOf(String(a.country).toLowerCase()) >= 0 ? [1000, 'both in ' + a.country, 'rule'] : [10, 'both in ' + a.country]);
  }
  if (hoursApart_(a, b) > Number(S('max hours apart'))) out.push([10, Math.round(hoursApart_(a, b)) + ' hours apart']);
  /* students are paired with someone from a different place of study when possible */
  const inst = p => String(p['studies at'] || '').toLowerCase().split(',')[0].trim();
  if (inst(a) && inst(a) === inst(b)) out.push([2, '']);
  return out;
}

/* what a pair bends, in words for Dion: every wish or request, and the bigger of the general preferences */
function bendWords_(a, b) {
  return bends_(a, b).filter(q => q[0] >= 10 || q[2]).map(q => q[1]).filter((x, j, all) => x && all.indexOf(x) === j).join('; ');
}
/* met: everything both people asked for. partly met: a wish from the questions isn't fully met.
   not met: a request from their note (a pair rule), or UK with UK or US with US */
function wishLevel_(a, b) {
  const q = bends_(a, b);
  return q.some(x => x[2] === 'rule') ? 'not met' : q.some(x => x[2] === 'wish') ? 'partly met' : 'met';
}
const WISH_COLOURS = { 'met': '#d9ead3', 'partly met': '#fce5cd', 'not met': '#f4cccc' };
/* colours many rows of the Pairs tab in one go: levels is { row number: level } */
function colourPairRows_(levels) {
  const sh = sheet_('Pairs'), n = sh.getLastRow() - 1, w = sh.getLastColumn();
  if (n < 1 || !Object.keys(levels).length) return;
  const range = sh.getRange(2, 1, n, w), bg = range.getBackgrounds();
  Object.keys(levels).forEach(r => { const i = Number(r) - 2; if (bg[i]) bg[i] = bg[i].map(() => WISH_COLOURS[levels[r]] || '#ffffff'); });
  range.setBackgrounds(bg);
}

/* pairs up a list. `avoid` holds "id|id" keys of people who have already worked together.
   Starts with whoever has the fewest good options, gives each the partner that bends the fewest wishes,
   and among equally good partners picks at random, favouring far away (mode "near": close by; "auto": near for a second piece).
   Returns [pairs, leftover]; each pair is [a, b, words saying what was bent] */
function makePairs_(list, avoid, mode) {
  const pool = list.slice(), pairs = [], N = list.length;
  /* work out once who can go with whom, and what it would bend: 0 or more, or -1 for never */
  const C = new Float64Array(N * N).fill(-1);
  list.forEach((x, i) => list.forEach((y, j) => {
    if (j <= i) return;
    const ok = !avoid[x.id + '|' + y.id] && !avoid[y.id + '|' + x.id] && !(x._partners || []).includes(y.id) && !conflict_(x, y) && !studentSplit_(x, y);
    if (ok) C[i * N + j] = C[j * N + i] = bends_(x, y).reduce((n, q) => n + q[0], 0);
  }));
  const at = new Map(list.map((x, i) => [x, i]));
  const hard = (x, y) => C[at.get(x) * N + at.get(y)] >= 0;
  const price = (x, y) => C[at.get(x) * N + at.get(y)];
  while (pool.length >= 2) {
    /* whoever has the fewest best options goes first (then the fewest options at all), so nobody's only good match is taken */
    let a = null, bestM = Infinity, bestN = Infinity, ties = [];
    const idx = pool.map(x => at.get(x));
    idx.forEach((i, k) => {
      let n = 0, m = 0, low = Infinity;
      for (const j of idx) {
        const c = C[i * N + j];
        if (c < 0) continue;
        n++;
        if (c < low) { low = c; m = 1; } else if (c === low) m++;
      }
      if (!n) return;
      if (m < bestM || (m === bestM && n < bestN)) { bestM = m; bestN = n; ties = [pool[k]]; }
      else if (m === bestM && n === bestN) ties.push(pool[k]);
    });
    if (!ties.length) break;
    a = ties[Math.floor(Math.random() * ties.length)];
    let cands = pool.filter(y => hard(a, y));
    const low = Math.min.apply(null, cands.map(y => price(a, y)));
    cands = cands.filter(y => price(a, y) === low);
    const nearer = mode === 'near' || (mode === 'auto' && ((a._partners || []).length + Number(a.collabs || 0)) > 0);
    const w = cands.map(b => nearer ? 1 / (distKm_(a, b) ** 2 + 1) : distKm_(a, b) ** 2 + 1), total = w.reduce((x, y) => x + y, 0);
    let v = Math.random() * total, i = 0;
    while (v > w[i] && i < w.length - 1) { v -= w[i]; i++; }
    const b = cands[i];
    const words = [bendWords_(a, b)].filter(Boolean);
    pool.splice(pool.indexOf(a), 1); pool.splice(pool.indexOf(b), 1);
    pairs.push([a, b, words.join('; ')]);
    avoid[a.id + '|' + b.id] = true;
    (a._partners = a._partners || []).push(b.id); (b._partners = b._partners || []).push(a.id);
    (a._with = a._with || []).push(b); (b._with = b._with || []).push(a);
  }
  /* placing people one at a time can leave a pair that bends a big wish. Swapping partners between two pairs
     often fixes it, so try every swap that lowers what the two pairs bend between them */
  const cost = (x, y) => hard(x, y) ? price(x, y) : Infinity;
  const relink = (x, from, to) => {
    x._partners.splice(x._partners.indexOf(from.id), 1, to.id); x._with.splice(x._with.indexOf(from), 1, to);
  };
  for (let round = 0; round < 5; round++) {
    let changed = false;
    pairs.forEach((p, i) => {
      if (price(p[0], p[1]) < 3) return;
      for (let j = 0; j < pairs.length; j++) {
        if (j === i) continue;
        const q = pairs[j], [a, b] = p, [c, d] = q, now = price(a, b) + price(c, d);
        const options = [[a, c, b, d], [a, d, b, c]].map(o => [o, cost(o[0], o[1]) + cost(o[2], o[3])]).sort((x, y) => x[1] - y[1]);
        if (!(options[0][1] < now)) continue;
        const [w, x, y, z] = options[0][0];
        [[a, b], [c, d]].forEach(([u, v]) => { delete avoid[u.id + '|' + v.id]; delete avoid[v.id + '|' + u.id]; });
        relink(w, w === a ? b : w === b ? a : w === c ? d : c, x); relink(x, x === a ? b : x === b ? a : x === c ? d : c, w);
        relink(y, y === a ? b : y === b ? a : y === c ? d : c, z); relink(z, z === a ? b : z === b ? a : z === c ? d : c, y);
        const words = bendWords_;
        pairs[i] = [w, x, words(w, x)]; pairs[j] = [y, z, words(y, z)];
        avoid[w.id + '|' + x.id] = avoid[y.id + '|' + z.id] = true;
        changed = true;
        break;
      }
    });
    if (!changed) break;
  }
  return [pairs, pool];
}

/* status "proposed": a suggested pair, waiting for the admin to approve it (Sound Maps, Approve proposed pairs). Nothing is emailed until then */
function createPair_(a, b, replaces, status, notes) {
  const id = id_('x'), token = Utilities.getUuid().replace(/-/g, '');
  if (notes) ensureColumns_('Pairs', ['match notes']);
  appendRow_('Pairs', {
    'match notes': notes || '',
    'id': id, 'issued': new Date().toISOString(), 'first id': a.id, 'second id': b.id,
    'first name': a.name, 'first place': a.place, 'second name': b.name, 'second place': b.place,
    'token': token, 'status': status || 'issued', 'replaces': replaces || ''
  });
  fresh_();
  return id;
}

function addPairToPerson_(personId, pairId, countIt) {
  const p = rows_('People').find(r => r.id === personId);
  const ids = String(p['pair id'] || '').split(',').filter(Boolean);
  ids.push(pairId);
  set_('People', p, 'pair id', ids.join(','));
  set_('People', p, 'status', 'paired');
  if (countIt) set_('People', p, 'collabs', Number(p.collabs || 0) + 1);
}

/* who is waiting to be paired: new people, people on standby, and anyone who asked for a second piece */
function waitingToPair_() {
  const inv = SpreadsheetApp.getActive().getSheetByName('Invites') ? rows_('Invites') : [];
  /* anyone waiting for a friend to say yes is held back for that piece. After "friend wait days" they are asked
     (friendWaitCheck) and only go into the draw if they click yes, which clears their "pair with" */
  const holding = p => {
    if (p['pair with'] !== 'friend') return false;
    return inv.some(r => r['from id'] === p.id && r.status === 'sent');
  };
  /* someone already in a proposed pair (waiting for approval) is held for that piece */
  const proposed = {};
  rows_('Pairs').filter(r => r.status === 'proposed' && !r.replaces).forEach(r => [r['first id'], r['second id']].forEach(id => proposed[id] = (proposed[id] || 0) + 1));
  /* someone who wants two pieces and is waiting on a friend still goes into the draw for their other piece */
  return rows_('People').filter(r => (r.status === 'waiting' || r.status === 'standby' || r.status === 'paired') && need_(r) > 0)
    .map(r => { r._held = (holding(r) ? 1 : 0) + (proposed[r.id] || 0); return r; }).filter(r => need_(r) - r._held > 0);
}

/* makes the pairs; nobody is paired again with someone they have already worked with */
/* Every pair is only proposed: it is written to the Pairs tab as "proposed", and nobody is emailed until the admin approves it */
function makeWeeklyPairs_(all) {
  const avoid = {}, made = [], count = {};
  /* "hold" in someone's pair rule keeps them out, to be paired by hand */
  const held = all.filter(p => rules_(p).some(r => r[0] === 'hold'));
  const people = all.filter(p => held.indexOf(p) < 0);
  rows_('Pairs').forEach(r => { avoid[r['first id'] + '|' + r['second id']] = true; });
  /* two Dyski alumni who were on the same residency are not suggested together (the admin can still pair them by hand) */
  people.filter(p => p.alumni).forEach(a => people.filter(b => b !== a && b.alumni && sameResidency_(a.alumni, b.alumni)).forEach(b => { avoid[a.id + '|' + b.id] = true; }));
  const left = p => need_(p) - (p._held || 0) - (count[p.id] || 0);
  const created = [];
  const take = list => list.forEach(([a, b, notes]) => {
    created.push([a, b, createPair_(a, b, '', 'proposed', notes)]);
    [a, b].forEach(p => { count[p.id] = (count[p.id] || 0) + 1; });
    made.push(a.name + ' (' + a.place + ') and ' + b.name + ' (' + b.place + ')' + (notes ? ' [' + notes + ']' : ''));
  });
  const pick = list => list[Math.floor(Math.random() * list.length)];
  /* every Dyski alumnus is paired with an alumnus from a different residency first; anyone left over joins everyone else */
  const alum = p => p.alumni || p['pair with'] === 'alumni';
  /* "doubtful" in someone's pair rule: Dion is unsure they will stay, so they are only ever someone's second piece,
     and never paired with another doubtful person. They wait for the second pieces below */
  const doubt = p => rules_(p).some(r => r[0] === 'doubtful');
  take(makePairs_(people.filter(p => alum(p) && left(p) > 0 && !doubt(p)), avoid, 'auto')[0]);
  const hasOne = p => !!(count[p.id] || Number(p.collabs || 0));
  /* a student and someone who is not, put in the same group by hand, are paired before the two draws below */
  const groups = {};
  people.forEach(p => rule_(p, 'group').forEach(g => { (groups[g] = groups[g] || []).push(p); }));
  Object.keys(groups).filter(g => groups[g].some(student_) && !groups[g].every(student_))
    .forEach(g => take(makePairs_(groups[g].filter(p => left(p) > 0 && !doubt(p)), avoid, 'auto')[0]));
  /* students are drawn among themselves, then everyone else, so an odd number is settled within each */
  [people.filter(student_), people.filter(p => !student_(p))].forEach(side => {
    /* then everyone gets one partner. With an odd number, someone who asked for only one is set aside for this round,
       to be paired with someone who asked for two in the next, so the odd one out is always someone who asked for two */
    let round = side.filter(p => left(p) > 0 && !count[p.id] && !doubt(p));
    let saved = null;
    /* someone still waiting on a friend's yes is the first choice to sit out, since they may have a partner coming anyway */
    if (round.length % 2 && round.some(p => p._held)) {
      const out = pick(round.filter(p => p._held)); round = round.filter(p => p !== out);
    } else if (round.length % 2 && side.some(p => left(p) > 1)) {
      const ones = round.filter(p => left(p) === 1 && !count[p.id] && !Number(p.collabs || 0));
      if (ones.length) { saved = pick(ones); round = round.filter(p => p !== saved); }
    }
    take(makePairs_(round, avoid, 'auto')[0]);
    /* then second pieces. With an odd number, one person who already has a partner waits, first in line next time */
    let second = side.filter(p => left(p) > 0);
    second.filter(doubt).forEach(d => second.filter(o => o !== d && (doubt(o) || !hasOne(o))).forEach(o => { avoid[d.id + '|' + o.id] = true; }));
    /* with an odd number, a doubtful person waits rather than someone with no partner yet */
    if (second.length % 2 && second.some(doubt)) { const out = pick(second.filter(doubt)); second = second.filter(p => p !== out); }
    if (second.length % 2) {
      const has = second.filter(p => p !== saved && hasOne(p) && !doubt(p));
      if (has.length) { const out = pick(has); second = second.filter(p => p !== out); }
    }
    take(makePairs_(second, avoid, 'auto')[0]);
  });
  /* standby is for people with no partner at all; someone waiting on a second piece just stays in line */
  const unpaired = people.filter(p => !count[p.id] && !Number(p.collabs || 0));
  /* once everyone has all their partners, each pair's notes and colour are worked out again: a wish met by
     someone's other partner (a friend they asked for, say) counts for both their pairs */
  if (created.length) {
    ensureColumns_('Pairs', ['match notes', 'wishes']);
    const B = bulk_('Pairs'), rowOf = {}, levels = {};
    rows_('Pairs').forEach(r => { rowOf[r.id] = r._row; });
    created.forEach(([a, b, id]) => {
      const row = B.byId(id), level = wishLevel_(a, b);
      B.set(row, 'match notes', bendWords_(a, b)); B.set(row, 'wishes', level);
      levels[rowOf[id]] = level;
    });
    B.save(); fresh_();
    colourPairRows_(levels);
  }
  return { made, unpaired, held };
}

/* tells the admin what was proposed, and remembers who was left without a partner so they get the standby email on approval */
function proposeNotice_(res, how) {
  PropertiesService.getScriptProperties().setProperty('proposalUnpaired', JSON.stringify(res.unpaired.map(p => p.id)));
  const list = rows_('Pairs').filter(r => r.status === 'proposed');
  const n = w => list.filter(r => r.wishes === w).length;
  const body = how + '\n\nProposed pairs, waiting for you (' + list.length + '): ' + n('met') + ' green, where everything both people asked for is met; ' +
    n('partly met') + ' amber, where a wish from the questions is only partly met; ' + n('not met') + ' red, where a request from someone\'s note is not met. ' +
    'The Pairs tab is coloured the same way.\n\n' +
    list.map(r => r['first name'] + ' (' + r['first place'] + ') and ' + r['second name'] + ' (' + r['second place'] + ')' + (r.replaces ? ', a new partner after a split' : '') + (r['match notes'] ? '\n   Check: ' + r['match notes'] : '')).join('\n') +
    (res.unpaired.length ? '\n\nWithout a partner this time: ' + res.unpaired.map(p => p.name + ' (' + p.place + ')').join(', ') : '') +
    ((res.held || []).length ? '\n\nHeld back to pair by hand (their pair rule says hold): ' + res.held.map(p => p.name + ' (' + p.place + ')').join(', ') : '') +
    '\n\nNobody has been emailed. To change a pair, type a different name into it on the Pairs tab (exactly as it is on the People tab), or delete the row. ' +
    'Then use Sound Maps, Check proposed pairs: it tells you if anyone is now in more pairs than they asked for, or left without a partner. ' +
    'When it all looks right, use Sound Maps, Approve proposed pairs. You can still pair two people yourself with Pair the two selected people.';
  MailApp.sendEmail({ to: S('admin email'), name: S('from name'), subject: 'Sound Maps: ' + list.length + ' proposed pairs to approve', body: body });
}

/* too few people to make good pairs, and nobody has waited long */
/* the button in the Sound Maps menu */
function pairEveryoneWaiting() {
  const ui = SpreadsheetApp.getUi();
  const people = waitingToPair_();
  if (people.length < 2) { ui.alert('Fewer than two people are waiting.'); return; }
  if (S('first pairing') && today_() < String(S('first pairing'))) {
    const early = ui.alert('The first pairing is set for ' + S('first pairing text') + '. Pair people now anyway?', ui.ButtonSet.YES_NO);
    if (early !== ui.Button.YES) return;
  }
  const res = makeWeeklyPairs_(people);
  proposeNotice_(res, 'Proposed with Pair everyone waiting.');
  let msg = 'Proposed ' + res.made.length + ' pairs (nobody has been emailed):\n\n' + res.made.join('\n');
  if (res.unpaired.length) msg += '\n\nWithout a partner this time: ' + res.unpaired.map(p => p.name + ' (' + p.place + ')').join(', ') + '.';
  ui.alert(msg + '\n\nThey are in the Pairs tab as "proposed", and the list is in your email. Delete or change any you don\'t want, then use Approve proposed pairs.');
}

/* the admin's approval: every row still marked "proposed" becomes a real pair and both people get their score.
   A row can be deleted first, or a name changed to swap someone in (the name must match one person on the People tab) */
/* reads the proposed pairs as Dion has left them: who each name now points to, which rows can't be read,
   and what his changes did (someone in more pairs than they asked for, someone swapped out and left without a partner) */
function proposedAsEdited_() {
  const people = rows_('People'), list = rows_('Pairs').filter(r => r.status === 'proposed');
  const live = p => p && GONE.indexOf(String(p.status).toLowerCase()) < 0;
  const same = (x, y) => String(x).trim().toLowerCase() === String(y).trim().toLowerCase();
  const who = (id, name) => {
    const byId = people.find(p => p.id === id);
    if (byId && same(byId.name, name)) return byId;
    const byName = people.filter(p => live(p) && same(p.name, name));
    return byName.length === 1 ? byName[0] : null;
  };
  const ok = [], bad = [], issues = [], count = {};
  list.forEach(r => {
    const a = who(r['first id'], r['first name']), b = who(r['second id'], r['second name']);
    if (!live(a) || !live(b) || a.id === b.id) {
      bad.push(r['first name'] + ' and ' + r['second name']);
      [[a, r['first name']], [b, r['second name']]].filter(([p]) => !live(p)).forEach(([, n]) =>
        issues.push('"' + n + '" doesn\'t match exactly one person on the People tab. Type the name exactly as it is there.'));
    } else ok.push({ r, a, b });
  });
  ok.forEach(({ a, b }) => [a, b].forEach(p => count[p.id] = (count[p.id] || 0) + 1));
  const seen = {};
  ok.forEach(({ a, b }) => [a, b].forEach(p => {
    if (seen[p.id] || count[p.id] <= need_(p)) return;
    seen[p.id] = 1;
    issues.push(p.name + ' is in ' + count[p.id] + ' proposed pairs but asked for ' + need_(p) + (Number(p.collabs || 0) ? ' more' : '') + '.');
  }));
  /* the person a row was proposed for, whose name has been typed over, and who is in no other proposed pair */
  const gone = {};
  list.forEach(r => [['first id', 'first name'], ['second id', 'second name']].forEach(([i, n]) => {
    const p = people.find(x => x.id === r[i]);
    if (p && !same(p.name, r[n]) && !count[p.id] && !gone[p.id]) {
      gone[p.id] = 1;
      issues.push(p.name + ' (' + p.place + ') is no longer in any proposed pair, so they would wait without a partner.');
    }
  }));
  return { ok, bad, issues, total: list.length };
}

/* the Sound Maps menu: check changes made by hand to the proposed pairs, without approving or emailing anyone */
function checkProposedPairs() {
  const ui = SpreadsheetApp.getUi();
  const res = proposedAsEdited_();
  if (!res.total) { ui.alert('There are no proposed pairs.'); return; }
  /* colour each pair again, as Dion's changes may have met or broken someone's wishes */
  ensureColumns_('Pairs', ['match notes', 'wishes']);
  res.ok.forEach(({ a, b }) => { a._with = []; b._with = []; });
  res.ok.forEach(({ a, b }) => { a._with.push(b); b._with.push(a); });
  const B = bulk_('Pairs'), levels = {};
  res.ok.forEach(({ r, a, b }) => {
    const row = B.byId(r.id), level = wishLevel_(a, b);
    B.set(row, 'wishes', level); B.set(row, 'match notes', bendWords_(a, b));
    levels[r._row] = level;
  });
  B.save(); fresh_();
  colourPairRows_(levels);
  if (!res.issues.length) { ui.alert(res.total + ' proposed pairs, and nothing to fix. When you are ready, use Approve proposed pairs.'); return; }
  ui.alert('Before approving, check these:\n\n' + res.issues.join('\n') + '\n\nNobody has been emailed.');
}

function approveProposedPairs() {
  const ui = SpreadsheetApp.getUi();
  const res = proposedAsEdited_();
  if (!res.total) { ui.alert('There are no proposed pairs.'); return; }
  const { ok, bad } = res;
  const shown = ok.slice(0, 25).map(x => x.a.name + ' (' + x.a.place + ') and ' + x.b.name + ' (' + x.b.place + ')').join('\n');
  let ask = 'Approve and email ' + ok.length + ' pairs?\n\n' + shown + (ok.length > 25 ? '\n...and ' + (ok.length - 25) + ' more, all on the Pairs tab.' : '');
  if (bad.length) ask += '\n\nLeft as proposed, because a name doesn\'t match exactly one person on the People tab: ' + bad.join('; ');
  const others = res.issues.filter(x => !/doesn't match exactly one person/.test(x));
  if (others.length) ask += '\n\nCheck these first:\n' + others.join('\n');
  if (!ok.length) { ui.alert(ask); return; }
  if (ui.alert(ask, ui.ButtonSet.YES_NO) !== ui.Button.YES) return;
  const lock = LockService.getScriptLock();
  lock.waitLock(30000);
  try {
    const P = bulk_('Pairs'), Q = bulk_('People'), when = new Date().toISOString();
    ok.forEach(({ r, a, b }) => {
      const row = P.byId(r.id);
      [['first id', a.id], ['first name', a.name], ['first place', a.place], ['second id', b.id], ['second name', b.name], ['second place', b.place],
        ['issued', when], ['status', 'issued']].forEach(([h, v]) => P.set(row, h, v));
      [a, b].forEach(p => {
        const pr = Q.byId(p.id);
        const ids = String(Q.get(pr, 'pair id') || '').split(',').filter(Boolean);
        ids.push(r.id);
        Q.set(pr, 'pair id', ids.join(','));
        Q.set(pr, 'status', 'paired');
        if (!r.replaces) Q.set(pr, 'collabs', Number(Q.get(pr, 'collabs') || 0) + 1);
      });
    });
    P.save(); Q.save();
  } finally { lock.releaseLock(); }
  ok.forEach(({ a, b, r }) => closeInvitesBetween_(a, b, r.id));
  fresh_();
  PropertiesService.getScriptProperties().setProperty('mainDrawApproved', new Date().toISOString());
  const sent = startScoreSending_();
  /* anyone left without a partner in the last proposal, and still without one, gets the standby email */
  const props = PropertiesService.getScriptProperties();
  const left = JSON.parse(props.getProperty('proposalUnpaired') || '[]');
  const stillProposed = {};
  rows_('Pairs').filter(r => r.status === 'proposed').forEach(r => { stillProposed[r['first id']] = 1; stillProposed[r['second id']] = 1; });
  rows_('People').filter(p => left.indexOf(p.id) >= 0 && p.status === 'waiting' && !Number(p.collabs || 0) && !stillProposed[p.id])
    .forEach(p => { send_('standby', p.email, vars_(p)); set_('People', p, 'status', 'standby'); });
  props.deleteProperty('proposalUnpaired');
  ui.alert('Approved ' + ok.length + ' pairs. The first ' + sent + ' have been emailed; the rest go out ' + SEND_BATCH_PAIRS + ' pairs every 10 minutes until everyone has their score.');
}

/* select two people on the People tab (hold Cmd or Ctrl to pick rows apart), then run this to pair them yourself */
function pairSelected() {
  const sh = SpreadsheetApp.getActiveSheet(), ui = SpreadsheetApp.getUi();
  if (sh.getName() !== 'People') { ui.alert('Select two people on the People tab first.'); return; }
  const ranges = sh.getActiveRangeList ? sh.getActiveRangeList().getRanges() : [sh.getActiveRange()];
  const nums = {};
  ranges.forEach(r => { for (let i = 0; i < r.getNumRows(); i++) if (r.getRow() + i > 1) nums[r.getRow() + i] = true; });
  const picked = rows_('People').filter(p => nums[p._row]);
  if (picked.length !== 2) { ui.alert('Select exactly two people (you picked ' + picked.length + '). Hold Cmd or Ctrl to pick two rows that are apart.'); return; }
  const [a, b] = picked;
  if (a.email && a.email === b.email) { ui.alert('These two rows have the same email.'); return; }
  const before = rows_('Pairs').filter(r => r.status !== 'split' && ((r['first id'] === a.id && r['second id'] === b.id) || (r['first id'] === b.id && r['second id'] === a.id)));
  const busy = [a, b].filter(p => need_(p) < 1).map(p => p.name);
  let ask = 'Pair ' + a.name + ' (' + a.place + ') with ' + b.name + ' (' + b.place + ')?';
  if (before.length) ask += '\n\nThey have already been paired together once.';
  if (busy.length) ask += '\n\n' + busy.join(' and ') + ' already ' + (busy.length > 1 ? 'have' : 'has') + ' a partner, so this would be an extra piece.';
  if (ui.alert(ask, ui.ButtonSet.YES_NO) !== ui.Button.YES) return;
  const id = createPair_(a, b);
  [a, b].forEach(p => addPairToPerson_(p.id, id, true));
  closeInvitesBetween_(a, b, id);
  if (ui.alert('Paired. Send them both their score email now?', ui.ButtonSet.YES_NO) === ui.Button.YES) emailNewPairs();
  else ui.alert('Saved. Their emails go out when you use Email pairs not yet emailed, or with Approve proposed pairs.');
}

/* runs at 8am on Mondays once automatic emails are on, but only does anything on the pairing day (Settings, "first pairing"):
   it proposes pairs for everyone waiting, like the button, and emails the admin the list to approve. Any other day it does nothing */
function weeklyPairing() {
  if (String(S('automatic pairing')).toLowerCase() !== 'yes') return;
  if (!S('first pairing') || today_() !== String(S('first pairing'))) return;
  const people = waitingToPair_();
  if (people.length < 2) {
    MailApp.sendEmail({ to: S('admin email'), name: S('from name'), subject: 'Sound Maps pairing: ' + people.length + ' waiting',
      body: people.length ? people[0].name + ' (' + people[0].place + ') is the only one waiting, so nobody was paired. Pair them by hand when you can.' : 'Nobody is waiting, so nobody was paired.' });
    return;
  }
  const res = makeWeeklyPairs_(people);
  proposeNotice_(res, 'This morning\'s pairing.');
}

function emailNewPairs(limit) {
  const byId = people_(), most = Number(limit) > 0 ? Number(limit) : Infinity;
  let sent = 0;
  rows_('Pairs').filter(r => !r.emailed && r.status === 'issued').forEach(pair => {
    if (sent >= most || !inTime_() || quotaLeft_() < 10) return;
    const a = byId[pair['first id']], b = byId[pair['second id']];
    if (!a || !b) return;
    const key = pair.replaces ? 'new partner' : 'score';
    [[a, b], [b, a]].forEach(([me, other]) => send_(key, me.email, vars_(me, other, pair)));
    set_('Pairs', pair, 'emailed', new Date());
    sent++;
  });
  try { SpreadsheetApp.getActive().toast('Emailed ' + sent + ' pairs'); } catch (e) {}
  return sent;
}

/* two people paired by hand or by approval: any invitation still open between them now points at their pair */
function closeInvitesBetween_(a, b, pairId) {
  if (!SpreadsheetApp.getActive().getSheetByName('Invites')) return;
  const mail = p => String(p.email || '').trim().toLowerCase();
  rows_('Invites').filter(r => r.status !== 'paired' && (
    (r['from id'] === a.id && String(r['friend email']).toLowerCase() === mail(b)) ||
    (r['from id'] === b.id && String(r['friend email']).toLowerCase() === mail(a))))
    .forEach(r => { set_('Invites', r, 'status', 'paired'); set_('Invites', r, 'answered', new Date()); set_('Invites', r, 'pair id', pairId); });
}

/* ---------- the sheet check ----------
   Every morning it compares People, Pairs and Invites. If anything disagrees it emails the admin a list; if all is well it sends nothing.
   It only reports: nothing in the sheet is changed */
function sheetProblems_() {
  const found = [];
  const people = rows_('People'), pairs = rows_('Pairs');
  const invites = SpreadsheetApp.getActive().getSheetByName('Invites') ? rows_('Invites') : [];
  [['People', people], ['Pairs', pairs], ['Invites', invites]].forEach(([tab, list]) => {
    const seen = {};
    list.forEach(r => { if (r.id) { if (seen[r.id]) found.push(tab + ': the id ' + r.id + ' is used more than once (rows ' + seen[r.id] + ' and ' + r._row + ').'); else seen[r.id] = r._row; } });
  });
  const personById = {}; people.forEach(p => personById[p.id] = p);
  const pairById = {}; pairs.forEach(x => pairById[x.id] = x);
  const live = x => x.status !== 'proposed';
  const label = p => p.name + ' (People row ' + p._row + ')';
  people.filter(p => EMAIL_STATUSES.indexOf(String(p.status)) >= 0)
    .forEach(p => found.push(label(p) + ' signed up by email and is not in the draw yet (status "' + p.status + '"). ' + (p.status === ASKED_EMAIL ? 'We have asked if they are 18 or over.' : String(p.notes || ''))));
  people.forEach(p => {
    if (GONE.indexOf(String(p.status).toLowerCase()) >= 0) return;
    const listed = String(p['pair id'] || '').split(',').map(x => x.trim()).filter(Boolean);
    listed.forEach(id => {
      const x = pairById[id];
      if (!x) found.push(label(p) + ' lists pair ' + id + ', which is not on the Pairs tab.');
      else if (x['first id'] !== p.id && x['second id'] !== p.id) found.push(label(p) + ' lists pair ' + id + ', but that pair is ' + x['first name'] + ' and ' + x['second name'] + '.');
    });
    pairs.filter(x => live(x) && (x['first id'] === p.id || x['second id'] === p.id) && listed.indexOf(x.id) < 0)
      .forEach(x => found.push(label(p) + ' is in pair ' + x.id + ' (' + x['first name'] + ' and ' + x['second name'] + '), but it is missing from their pair id column.'));
  });
  pairs.filter(live).forEach(x => [x['first id'], x['second id']].forEach(id => { if (!personById[id]) found.push('Pair ' + x.id + ' (Pairs row ' + x._row + ') names someone not on the People tab: ' + id + '.'); }));
  invites.forEach(r => {
    const who = 'Invitation from ' + r['from name'] + ' to ' + r['friend name'] + ' (Invites row ' + r._row + ')';
    if (r.status === 'paired') {
      /* the friend may have signed up with a different email from the one invited, so only the inviter is checked */
      const x = pairById[r['pair id']];
      if (!x) found.push(who + ' is marked paired but points at no pair' + (r['pair id'] ? ' (' + r['pair id'] + ')' : '') + '.');
      else if ([x['first id'], x['second id']].indexOf(r['from id']) < 0)
        found.push(who + ' points at pair ' + x.id + ', which is ' + x['first name'] + ' and ' + x['second name'] + '.');
    } else if (r['pair id']) found.push(who + ' has a pair id but its status is "' + r.status + '".');
  });
  return found;
}

function sheetCheck() {
  const found = sheetProblems_();
  if (!found.length) return found;
  MailApp.sendEmail({ to: S('admin email'), name: S('from name'), subject: 'Sound Maps sheet check: ' + found.length + (found.length === 1 ? ' thing' : ' things') + ' to look at',
    body: 'The morning check found these in the Sound Maps sheet. Nothing has been changed.\n\n' + found.join('\n\n') });
  return found;
}

function sheetCheckNow() {
  const found = sheetCheck();
  say_(found.length ? found.length + ' things to look at. They are in your email.' : 'All good: People, Pairs and Invites agree.');
}

/* run once: the sheet check runs every morning at 7am, whether or not the automatic emails are on */
function turnOnSheetCheck() {
  ScriptApp.getProjectTriggers().filter(t => t.getHandlerFunction() === 'sheetCheck').forEach(t => ScriptApp.deleteTrigger(t));
  ScriptApp.newTrigger('sheetCheck').timeBased().everyDays(1).atHour(7).create();
  say_('The sheet check will now run every morning at 7am, and email you only if something in the sheet disagrees.');
}

/* ---------- the morning job: check ins, re-pairing, scheduled emails, reminders and the daily summary ---------- */

function days_(since) {
  return (Date.now() - new Date(since).getTime()) / 864e5;
}

function checkIn_(b) {
  const pair = rows_('Pairs').find(r => r.token && r.token === String(b.t || ''));
  if (!pair) throw new Error('This link is not valid');
  const col = b.w === 'b' ? 'second check' : 'first check', state = b.s === 'silent' ? 'silent' : 'ok';
  const side = b.w === 'b' ? 'second' : 'first';
  if (b.contact || b.helping) {
    ensureColumns_('Pairs', ['first contact', 'second contact', 'first note', 'second note']);
    if (CONTACT_OPTIONS.indexOf(String(b.contact)) >= 0) set_('Pairs', pair, side + ' contact', String(b.contact));
    if (b.helping) set_('Pairs', pair, side + ' note', String(b.helping).slice(0, 300));
  } else set_('Pairs', pair, col, state + ' ' + new Date().toISOString());
  return { ok: true, state: state };
}

function today_() {
  return Utilities.formatDate(new Date(), 'GMT', 'yyyy-MM-dd');
}

function dateStr_(v) {
  if (!v) return '';
  return v instanceof Date ? Utilities.formatDate(v, 'GMT', 'yyyy-MM-dd') : String(v).trim();
}

function dailyCheck() {
  /* 0. anyone who ticked the mailing list box but Kit could not take at the time */
  RUN_START = Date.now();
  try { listCatchUp_(); } catch (e) { console.log('mailing list catch up: ' + e); }
  const byId = people_(), log = [], friendPairs = friendPairIds_();
  questionsReminder_(log);

  /* 1. a week in: ask each person how it's going */
  rows_('Pairs').filter(r => r.status === 'issued' && r.emailed && !r['check in sent'] && !friendPairs[r.id] && days_(startOf_(r)) >= Number(S('check in after days'))).forEach(pair => {
    if (!inTime_()) return;
    const a = byId[pair['first id']], b = byId[pair['second id']];
    if (!a || !b) return;
    [[a, b], [b, a]].forEach(([me, other]) => send_('checkin', me.email, vars_(me, other, pair)));
    set_('Pairs', pair, 'check in sent', new Date());
    log.push('Check in sent: ' + a.name + ' and ' + b.name);
  });

  /* 2. three days after the check in. Nobody answered: the pair is closed (they can still send a piece in).
     One says they've heard nothing and the other hasn't said they're working on it: the pair splits, and the
     person left goes into the re-pair pool */
  rows_('Pairs').filter(r => r.status === 'issued' && r['check in sent'] && days_(r['check in sent']) >= Number(S('split after days'))).forEach(pair => {
    if (!inTime_()) return;
    const fa = String(pair['first check'] || ''), fb = String(pair['second check'] || '');
    const a = byId[pair['first id']], b = byId[pair['second id']];
    if (!fa && !fb) {
      set_('Pairs', pair, 'status', 'closed');
      fresh_();
      [[a, b], [b, a]].forEach(([me, other]) => { if (me) send_('closed', me.email, vars_(me, other, pair)); });
      log.push('Closed, nobody answered the check in: ' + pair['first name'] + ' and ' + pair['second name']);
      return;
    }
    const aSilent = fa.indexOf('silent') === 0, bSilent = fb.indexOf('silent') === 0;
    if (aSilent === bSilent) return;                    // both say they've heard nothing, or neither does: leave them be
    if ((aSilent ? fb : fa).indexOf('ok') === 0) return;  // the other says they're working on it
    set_('Pairs', pair, 'status', 'split');
    fresh_();
    const keep = aSilent ? a : b, quiet = aSilent ? b : a;
    if (quiet) send_('quiet partner', quiet.email, vars_(quiet, keep));
    if (keep) { ensureColumns_('People', ['repair from']); set_('People', keep, 'repair from', pair.id); }
    log.push('Split: ' + (keep && keep.name) + ' heard nothing from ' + (quiet && quiet.name));
  });
  repairPool_(log);

  /* 3. emails with a "send on" date in the Emails tab (getting ready, halfway, album) */
  const rows = emailRows_(), today = today_(), em = SpreadsheetApp.getActive().getSheetByName('Emails');
  Object.keys(rows).forEach(key => {
    const t = rows[key], on = dateStr_(t.sendOn);
    if (!on || t.sent || on > today || !t.row) return;
    let n = 0;
    if (key === 'ready') {
      rows_('People').filter(p => p.status === 'waiting').forEach(p => { send_(key, p.email, vars_(p)); n++; });
    } else if (key === 'album') {
      rows_('Pairs').filter(r => r.status === 'published').forEach(pair => {
        const a = byId[pair['first id']], b = byId[pair['second id']];
        [[a, b], [b, a]].forEach(([me, other]) => { if (me) { send_(key, me.email, vars_(me, other, pair)); n++; } });
      });
    } else return;
    em.getRange(t.row, 6).setValue('sent to ' + n + ' on ' + today);
    log.push('Sent "' + key + '" to ' + n + ' people');
  });

  /* 4. each pair's own deadline: halfway note, reminder a few days before, gentle note the day after */
  ensureColumns_('Pairs', ['halfway sent']);
  rows_('Pairs').filter(r => r.status === 'issued' && r.emailed).forEach(pair => {
    if (!inTime_()) return;
    const a = byId[pair['first id']], b = byId[pair['second id']];
    const due = dueDate_(pair), start = startOf_(pair), now = Date.now();
    const toDue = (due - now) / 864e5, half = start.getTime() + (due - start) / 2;
    const both = key => [[a, b], [b, a]].forEach(([me, other]) => { if (me) send_(key, me.email, vars_(me, other, pair)); });
    const names = pair['first name'] + ' and ' + pair['second name'];
    if (!pair['halfway sent'] && now >= half && toDue > Number(S('remind days before'))) {
      both('halfway'); set_('Pairs', pair, 'halfway sent', new Date()); log.push('Halfway note: ' + names);
    } else if (!pair.reminded && toDue <= Number(S('remind days before')) && toDue > 0) {
      both('reminder'); set_('Pairs', pair, 'reminded', new Date()); log.push('Reminder sent: ' + names);
    } else if (!pair['late sent'] && toDue < -0.5) {
      both('late'); set_('Pairs', pair, 'late sent', new Date()); log.push('Late note sent: ' + names);
    }
  });

  /* 6. the daily summary for the admin */
  if (String(S('daily summary')).toLowerCase() !== 'no') {
    const people = rows_('People'), pairs = rows_('Pairs');
    const c = st => pairs.filter(r => r.status === st).length;
    const body = 'Sound Maps | Duets\n\n' +
      'Signed up: ' + people.length + ' (' + people.filter(p => p.status === 'waiting').length + ' waiting)\n' +
      'Pairs working: ' + c('issued') + '\nPieces sent in: ' + c('submitted') + '\nPublished: ' + c('published') + '\nSplit: ' + c('split') + '\nClosed: ' + c('closed') + '\n' +
      'Answered the pairing questions: ' + people.filter(p => p.answered).length + '\nLeft: ' + people.filter(p => String(p.status) === 'left').length +
      (people.some(p => p.left && days_(p.left) < 1) ? ' (since yesterday: ' + people.filter(p => p.left && days_(p.left) < 1).map(p => p.name).join(', ') + ')' : '') + '\n' + mapsReady_(people) + '\n\n' +
      (log.length ? 'Today:\n' + log.join('\n') : 'Nothing new today.');
    MailApp.sendEmail({ to: S('admin email'), name: S('from name'), subject: 'Sound Maps daily: ' + (log.length ? log.length + ' updates' : 'all quiet'), body: body });
  }
}

/* ---------- submitting and publishing ---------- */

/* who is acting on a pair page: the key on their link decides; the name chooser is only for old links without a key */
function whoOnPage_(pair, b) {
  const byId = people_(), a = byId[pair['first id']], c = byId[pair['second id']];
  const fromKey = b.k && a && a.key && String(b.k) === String(a.key) ? 'a' : b.k && c && c.key && String(b.k) === String(c.key) ? 'b' : '';
  if (fromKey && b.who && b.who !== fromKey) throw new Error('This page opened with your own link, so it can only act for you. Your partner can use the link from their own email.');
  return fromKey || b.who;
}

function submitTrack_(b) {
  const pair = rows_('Pairs').find(r => r.token && r.token === String(b.t || ''));
  if (!pair) throw new Error('This link is not valid');
  b.who = whoOnPage_(pair, b);
  if (pair.status === 'split') throw new Error('This pairing has ended. If you are waiting for a new partner, we will email you your new score. Any questions, email hello@dyski.co.');
  /* one of the two sends it in, once. After that, changes come to us by email */
  if (b.who !== 'a' && b.who !== 'b') throw new Error('Please choose who is sending it');
  const sender = b.who === 'a' ? pair['first name'] : pair['second name'];
  if (pair['track title']) throw new Error('Your piece is already in, sent by ' + (pair['sent by'] || 'one of you') + '. If it needs changing, email hello@dyski.co.');
  const title = String(b.title || '').trim().slice(0, 100), link = String(b.link || '').trim().slice(0, 500);
  if (!title || !/^https?:\/\//.test(link)) throw new Error('Please give a title and a download link');
  const first = !pair.submitted;
  ensureColumns_('Pairs', ['sent by']);
  set_('Pairs', pair, 'sent by', sender);
  set_('Pairs', pair, 'track title', title);
  set_('Pairs', pair, 'download link', link);
  set_('Pairs', pair, 'message', String(b.note || '').slice(0, 1000));
  if (b.own) { ensureColumns_('Pairs', ['own work']); set_('Pairs', pair, 'own work', 'yes'); }
  set_('Pairs', pair, 'submitted', new Date());
  if (pair.status !== 'published') set_('Pairs', pair, 'status', 'submitted');
  fresh_();
  if (first) {
    const byId = people_(), a = byId[pair['first id']], bb = byId[pair['second id']];
    pair['track title'] = title;
    [[a, bb], [bb, a]].forEach(([me, other]) => { if (me) send_('received', me.email, vars_(me, other, pair)); });
  }
  MailApp.sendEmail({ to: S('admin email'), name: S('from name'),
    subject: (first ? 'Sound Maps | Duets track in: ' : 'Sound Maps | Duets track UPDATED: ') + title,
    body: pair['first name'] + ' (' + pair['first place'] + ') and ' + pair['second name'] + ' (' + pair['second place'] + ')\n\n' +
      'Title: ' + title + '\nDownload: ' + link + '\n\n' + (b.note || '') + '\n\n' +
      (first ? 'To publish: wait until both have said yes on their page (you will get an email each time), then add it to the Bandcamp album, paste the track embed code into the Pairs tab, then Sound Maps > Publish selected pair.' : 'They sent it again, so the title or file may have changed. The Pairs tab and the site now show the new title. If it is already on Bandcamp, change it there too.') });
  return { ok: true };
}

/* "Both say yes": each of the two says yes to sharing the piece, with a few words if they like.
   Each answer is kept on its own side, so neither overwrites the other, and neither sees the other's words */
function sayYes_(b) {
  const pair = rows_('Pairs').find(r => r.token && r.token === String(b.t || ''));
  if (!pair) throw new Error('This link is not valid');
  b.who = whoOnPage_(pair, b);
  if (b.who !== 'a' && b.who !== 'b') throw new Error('Please choose who you are');
  if (!pair['track title']) throw new Error('Once your piece is in, you can each say yes here to sharing it.');
  if (!b.share) throw new Error('Please tick the box to say yes to sharing your piece');
  const side = b.who === 'a' ? 'first' : 'second', name = pair[side + ' name'];
  ensureColumns_('Pairs', ['first yes', 'second yes', 'first words', 'second words', 'first quote', 'second quote']);
  set_('Pairs', pair, side + ' yes', 'yes');
  set_('Pairs', pair, side + ' words', String(b.words || '').trim().slice(0, 1000));
  set_('Pairs', pair, side + ' quote', b.quote ? 'yes' : '');
  const other = b.who === 'a' ? 'second' : 'first', both = pair[other + ' yes'] === 'yes';
  MailApp.sendEmail({ to: S('admin email'), name: S('from name'),
    subject: 'Sound Maps | Duets: ' + name + ' said yes to sharing',
    body: pair['first name'] + ' (' + pair['first place'] + ') and ' + pair['second name'] + ' (' + pair['second place'] + ')\n\n' +
      (both ? 'Both have now said yes, so the piece can be published.' : 'Still waiting for ' + pair[other + ' name'] + ' to say yes.') +
      (b.words ? '\n\n' + name + (b.quote ? ' (happy to be quoted)' : ' (not for quoting)') + ':\n' + String(b.words).slice(0, 1000) : '') });
  return { ok: true, both: both };
}

/* select any cell in a Pairs row, then run this */
function publishSelected() {
  const sh = SpreadsheetApp.getActiveSheet(), ui = SpreadsheetApp.getUi();
  if (sh.getName() !== 'Pairs') { ui.alert('Select a row on the Pairs tab first.'); return; }
  const row = sh.getActiveRange().getRow();
  if (row < 2) return;
  const pair = rows_('Pairs').find(r => r._row === row);
  if (!pair['bandcamp embed'] && !pair['audio url']) { ui.alert('Paste the Bandcamp embed code (or an audio url) first.'); return; }
  if (!pair['track title']) { ui.alert('Add a track title first.'); return; }
  /* a piece is shared only when both have said yes on their page; anything else is the admin's call */
  const ya = pair['first yes'] === 'yes', yb = pair['second yes'] === 'yes';
  if (!(ya && yb)) {
    const said = ya ? 'Only ' + pair['first name'] + ' has said yes' : yb ? 'Only ' + pair['second name'] + ' has said yes' : 'Neither of them has said yes yet';
    if (ui.alert(said + ' to sharing this piece. Publish it anyway?', ui.ButtonSet.YES_NO) !== ui.Button.YES) return;
  }
  set_('Pairs', row, 'status', 'published');
  set_('Pairs', row, 'published', new Date());
  fresh_();
  ui.alert('Published. It will show on the map within a minute or so.');
}

/* ---------- reading pairs for the site ---------- */

function personPublic_(p) {
  return { name: p.name, place: p.place, lat: Number(p.lat), lon: Number(p.lon), link: String(p['website or social'] || '') };
}

function pairPublic_(pair, byId, includeTrack) {
  const a = byId[pair['first id']], b = byId[pair['second id']];
  if (!a || !b) return null;
  const issued = pair.issued instanceof Date ? pair.issued.toISOString() : String(pair.issued);
  const out = { id: pair.id, issued: issued, status: pair.status, a: personPublic_(a), b: personPublic_(b) };
  if (pair.published) out.published = pair.published instanceof Date ? pair.published.toISOString() : String(pair.published);
  if (includeTrack) out.track = {
    title: pair['track title'], bandcamp: String(pair['bandcamp embed'] || ''), audio: String(pair['audio url'] || ''),
    note: String(pair.message || '')
  };
  return out;
}

/* a pair still making their piece, for its score on the public map: places only, no names until the piece is published */
function workingPair_(id) {
  const r = rows_('Pairs').find(x => x.id === id && (x.status === 'issued' || x.status === 'submitted') && x.emailed);
  const out = r && pairPublic_(r, people_(), false);
  if (!out) return { error: 'That pair is not on the map any more.' };
  out.a.name = ''; out.b.name = ''; out.a.link = ''; out.b.link = '';
  return out;
}

function publishedPairs_() {
  const cache = CacheService.getScriptCache(), hit = cache.get('published');
  if (hit) return JSON.parse(hit);
  const byId = people_();
  const list = rows_('Pairs').filter(r => r.status === 'published').map(r => pairPublic_(r, byId, true)).filter(Boolean);
  cache.put('published', JSON.stringify(list), 60);
  return list;
}

/* who is taking part, for the public map: no names or emails, places rounded to about 10 km with the place name for the hover label,
   and lines for pairs that are working on a piece (published pieces come from publishedPairs_) */
function mapSummary_() {
  const cache = CacheService.getScriptCache(), hit = cache.get('mapsummary');
  if (hit) return JSON.parse(hit);
  const people = rows_('People').filter(p => p.lat !== '' && p.lon !== '' && GONE.concat(EMAIL_STATUSES).indexOf(String(p.status).toLowerCase()) < 0);
  const r1 = v => Math.round(Number(v) * 10) / 10;
  /* dates go out rounded down to the start of the week (as a day number), so the map can replay the project
     as it grew without showing when anyone signed up to the day */
  const DAY = 864e5, now = Date.now();
  const when = v => { const t = v instanceof Date ? v.getTime() : Date.parse(v); return isFinite(t) ? t : 0; };
  const week = t => t ? Math.floor((Math.floor(t / DAY) - 4) / 7) * 7 + 4 : 0; /* day number of that week's Monday */
  const dots = {}, emails = {}, countries = {};
  people.forEach(p => {
    emails[String(p.email).toLowerCase()] = 1;
    if (p.country) countries[String(p.country).toLowerCase()] = 1;
    const k = r1(p.lat) + ',' + r1(p.lon), t = when(p['signed up']);
    const d = dots[k] || (dots[k] = { first: t || Infinity, last: 0, place: '' });
    if (!d.place && p.place) d.place = String(p.place);
    if (t) { d.first = Math.min(d.first, t); d.last = Math.max(d.last, t); }
  });
  const byId = people_();
  /* pairs at work, and pairs whose piece is in but not yet published, keep their faint line */
  const lines = rows_('Pairs').filter(r => (r.status === 'issued' || r.status === 'submitted') && r.emailed).map(r => {
    const a = byId[r['first id']], b = byId[r['second id']];
    return a && b ? [r1(a.lat), r1(a.lon), r1(b.lat), r1(b.lon), week(when(r.issued)), r.id] : null;
  }).filter(Boolean);
  const out = {
    people: Object.keys(emails).length, places: Object.keys(dots).length, countries: Object.keys(countries).length,
    dots: Object.keys(dots).map(k => {
      const d = dots[k], ll = k.split(',').map(Number);
      return [ll[0], ll[1], week(isFinite(d.first) ? d.first : 0), d.last && now - d.last < 7 * DAY ? 1 : 0, d.place];
    }), lines: lines
  };
  cache.put('mapsummary', JSON.stringify(out), 300);
  return out;
}

function pairFor_(id, token, k) {
  const byId = people_(), all = rows_('Pairs');
  if (token) {
    const pair = all.find(r => r.token && r.token === String(token));
    if (!pair) return { error: 'This link is not valid' };
    const out = pairPublic_(pair, byId, true);
    out.private = true;
    out.split = pair.status === 'split';
    out.due = dueText_(pair);
    out.submitted = pair['track title'] ? { title: pair['track title'], link: pair['download link'], by: String(pair['sent by'] || '') } : null;
    /* the two of them can see each other's email on their own page */
    const a = byId[pair['first id']], b = byId[pair['second id']];
    out.a.email = a.email; out.b.email = b.email;
    /* who opened it: only when the key on their link fits one of the two */
    if (k && a.key && String(k) === String(a.key)) out.me = 'a';
    else if (k && b.key && String(k) === String(b.key)) out.me = 'b';
    out.yes = { a: pair['first yes'] === 'yes', b: pair['second yes'] === 'yes' };
    out.checkin = !friendPairIds_()[pair.id];
    return out;
  }
  const pair = all.find(r => r.id === id && r.status === 'published');
  return pair ? pairPublic_(pair, byId, true) : { error: 'Not found' };
}

/* ---------- map data cache in Drive ---------- */

function folder_() {
  const it = DriveApp.getFoldersByName(DRIVE_FOLDER_NAME);
  return it.hasNext() ? it.next() : DriveApp.createFolder(DRIVE_FOLDER_NAME);
}

function validKey_(key) {
  return /^-?\d{1,2}\.\d{3},-?\d{1,3}\.\d{3}$/.test(String(key || ''));
}

function readPlace_(key) {
  if (!validKey_(key)) return { error: 'Bad key' };
  const files = folder_().getFilesByName(key + '.json');
  if (!files.hasNext()) return { missing: true };
  return { data: JSON.parse(files.next().getBlob().getDataAsString()) };
}

function savePlace_(b) {
  if (!validKey_(b.key)) throw new Error('Bad key');
  const text = JSON.stringify(b.data || {});
  if (text.length > 1500000 || !b.data || !b.data.dem || !Array.isArray(b.data.f)) throw new Error('Bad map data');
  const f = folder_();
  if (f.getFilesByName(b.key + '.json').hasNext()) return { ok: true, exists: true };
  f.createFile(b.key + '.json', text, 'application/json');
  return { ok: true };
}

/* how many people's place maps are already saved in Drive (2 km maps are saved under the longitude plus 360, see js/placedata.js) (each is drawn and saved in their browser as they sign up) */
function mapsReady_(people) {
  const keys = {};
  people.forEach(p => { if (p.lat !== '' && p.lon !== '') keys[Number(p.lat).toFixed(3) + ',' + (Number(p.lon) + 360).toFixed(3)] = p.name + ' (' + p.place + ')'; });
  const all = Object.keys(keys), f = folder_();
  const missing = all.filter(k => !f.getFilesByName(k + '.json').hasNext()).map(k => keys[k]);
  return 'Place maps ready: ' + (all.length - missing.length) + ' of ' + all.length +
    (missing.length ? ' (still to draw: ' + missing.join(', ') + '. Each one draws itself the first time their score is opened, it just takes longer)' : '');
}

/* ---------- deadlines: each pair has its own ---------- */

/* when a pair's four weeks begin: the day their score went out, or the first pairing day for a pair made earlier
   (an alumnus and the friend they invited), so they start with everyone else */
function startOf_(pair) {
  let start = new Date(pair.emailed || pair.issued || new Date());
  const first = S('first pairing');
  if (first) { const f = new Date(String(first) + 'T08:00:00Z'); if (start < f) start = f; }
  return start;
}

function dueDate_(pair) {
  const start = startOf_(pair);
  let days = (Number(S('weeks per pair')) || 4) * 7;
  let due = new Date(start.getTime() + days * 864e5);
  const cap = S('last pieces due');
  if (cap) { const c = new Date(String(cap) + 'T12:00:00Z'); if (due > c) due = c; }
  return due;
}

function dueText_(pair) {
  return Utilities.formatDate(dueDate_(pair), 'Europe/London', 'EEEE d MMMM');
}

function signupsOpen_() {
  const close = S('signups close date');
  if (!close) return true;
  return today_() <= String(close);
}

/* adds any missing columns to the end of a tab's header row */
function ensureColumns_(name, cols) {
  const sh = sheet_(name), head = sh.getRange(1, 1, 1, Math.max(1, sh.getLastColumn())).getValues()[0];
  cols.filter(c => head.indexOf(c) < 0).forEach(c => sh.getRange(1, sh.getLastColumn() + 1).setValue(c).setFontWeight('bold'));
}



/* ---------- pairing questions, leaving and sending in batches (December 2026) ----------
   Everyone has a private key, in their own links (questions.html?k=, leave.html?k=), so nobody has to type their email.
   A key is only ever given out in an email to that person, or straight back to the browser that has just signed up. */

const EXPERIENCE_OPTIONS = ["I'm new to it and finding my way", 'I make it regularly, alongside other work', 'I release, perform or exhibit my work', "It's my job (performing, composing, session work, sound design)", 'I research or teach it (at a university or similar)'];
const MAKES_OPTIONS = ['Electronic music: synths, modular, production', 'Instruments, voice and songs', 'Composition and scores', 'Improvisation and experimental music', 'Field recording and found sound', 'Sound art, installation and research', 'Other'];
const PARTNER_OPTIONS = ['Someone who makes similar things to me', 'Someone who makes different things from me', 'Surprise me'];
const WAYS_OPTIONS = ['Sending sounds back and forth', 'Taking turns on one piece', 'Each making half', 'Talking it through first', 'Playing live together', "Surprise me, I'd like to try a new way"];
const CONTACT_OPTIONS = ['Not yet', '1 or 2', '3 to 5', '6 or more'];
const ANSWER_COLUMNS = ['key', 'questions sent', 'answered', 'experience', 'makes', 'makes other', 'partner type', 'ways', 'try', 'note', 'research ok', 'questions reminded', 'left', 'repair from', 'pair rule'];
const SEND_BATCH_PAIRS = 40, QUESTIONS_BATCH = 100;

/* long jobs stop before Google's 6 minute limit and carry on in their next run */
let RUN_START = 0;
function inTime_() { return !RUN_START || Date.now() - RUN_START < 270000; }
function quotaLeft_() { try { return MailApp.getRemainingDailyQuota(); } catch (e) { return 1500; } }

function keyOf_(p) {
  if (p.key) return p.key;
  ensureColumns_('People', ANSWER_COLUMNS);
  const k = Utilities.getUuid().replace(/-/g, '');
  set_('People', p, 'key', k);
  p.key = k;
  return k;
}

function byKey_(k) {
  k = String(k || '').trim();
  if (!/^[a-f0-9]{32}$/.test(k)) return null;
  const sh = SpreadsheetApp.getActive().getSheetByName('People');
  if (!sh || sh.getRange(1, 1, 1, sh.getLastColumn()).getValues()[0].indexOf('key') < 0) return null;
  return rows_('People').find(r => String(r.key) === k) || null;
}

function partnersOf_(p) {
  const byId = people_();
  return rows_('Pairs').filter(r => ['issued', 'submitted', 'published'].indexOf(String(r.status)) >= 0 && (r['first id'] === p.id || r['second id'] === p.id))
    .map(r => byId[r['first id'] === p.id ? r['second id'] : r['first id']]).filter(Boolean);
}

/* the questions page: who this is, and any answers already given */
function me_(k) {
  const p = byKey_(k);
  if (!p) return { error: 'This link is not working. Please use the whole link from your email.' };
  if (String(p.status) === 'left') return { left: true, name: p.name };
  const list = s => String(s || '').split(' | ').filter(Boolean);
  return { name: p.name, place: p.place, answered: !!p.answered, open: signupsOpen_(),
    partners: partnersOf_(p).map(x => x.name + ' in ' + x.place), wantsNew: need_(p) > 0,
    answers: { experience: list(p.experience), makes: list(p.makes), makesOther: p['makes other'] || '', partner: p['partner type'] || '', ways: list(p.ways), try: p.try || '', note: p.note || '', research: String(p['research ok']) === 'yes' } };
}

function answers_(b) {
  const p = byKey_(b.k);
  if (!p) throw new Error('This link is not working. Please use the whole link from your email.');
  if (String(p.status) === 'left') throw new Error('You have left Sound Maps | Duets. Email hello@dyski.co to come back.');
  ensureColumns_('People', ANSWER_COLUMNS);
  const one = (v, opts) => opts.indexOf(String(v || '')) >= 0 ? String(v) : '';
  const many = (v, opts) => (Array.isArray(v) ? v : []).map(String).filter(x => opts.indexOf(x) >= 0).join(' | ');
  const text = (v, n) => stripLinks_(String(v || '').trim()).slice(0, n);
  const updates = {};
  [['experience', many(Array.isArray(b.experience) ? b.experience : [b.experience], EXPERIENCE_OPTIONS)], ['makes', many(b.makes, MAKES_OPTIONS).split(' | ').filter(Boolean).slice(0, 2).join(' | ')], ['makes other', text(b.makesOther, 120)], ['partner type', one(b.partner, PARTNER_OPTIONS)],
    ['ways', many(b.ways, WAYS_OPTIONS)], ['try', text(b.try, 300)], ['note', text(b.note, 600)], ['research ok', b.research ? 'yes' : ''], ['answered', new Date()]]
    .forEach(([h, v]) => { updates[h] = v; });
  writeRow_('People', p, updates);
  return { ok: true };
}

/* several cells of one row in a single write, so a busy moment doesn't keep everyone else waiting */
function writeRow_(name, row, updates) {
  const sh = sheet_(name), width = sh.getLastColumn(), head = sh.getRange(1, 1, 1, width).getValues()[0];
  const r = rowNow_(name, sh, head, row), range = sh.getRange(r, 1, 1, width), vals = range.getValues()[0];
  Object.keys(updates).forEach(h => {
    const c = head.indexOf(h);
    if (c < 0) throw new Error('Missing column "' + h + '". Run Sound Maps > Set up the sheet again.');
    vals[c] = updates[h];
  });
  range.setValues([vals]);
}

/* leaving: before pairing, out of the draw; after pairing, the pair ends and the partner goes into the re-pair pool */
function leave_(b) {
  const p = byKey_(b.k);
  if (!p) throw new Error('This link is not working. Please use the whole link from your email.');
  if (GONE.indexOf(String(p.status).toLowerCase()) >= 0) return { ok: true, already: true };
  ensureColumns_('People', ANSWER_COLUMNS);
  set_('People', p, 'status', 'left');
  set_('People', p, 'left', new Date());
  set_('People', p, 'repair from', '');
  const note = String(b.note || '').trim().slice(0, 300);
  if (note) set_('People', p, 'notes', (p.notes ? p.notes + ' | ' : '') + 'Left: ' + note);
  const byId = people_();
  rows_('Pairs').filter(r => r['first id'] === p.id || r['second id'] === p.id).forEach(r => {
    if (r.status === 'proposed') { set_('Pairs', r, 'status', 'cancelled'); return; }
    if (r.status !== 'issued') return;
    set_('Pairs', r, 'status', 'split');
    const other = byId[r['first id'] === p.id ? r['second id'] : r['first id']];
    if (other && GONE.indexOf(String(other.status).toLowerCase()) < 0) set_('People', other, 'repair from', r.id);
  });
  if (SpreadsheetApp.getActive().getSheetByName('Invites'))
    rows_('Invites').filter(r => r['from id'] === p.id && r.status === 'sent').forEach(r => set_('Invites', r, 'status', 'withdrawn'));
  fresh_();
  return { ok: true };
}

/* everyone whose partner left or went quiet is paired with someone else from the pool, and emailed, with no approval step */
function repairPool_(log) {
  const sh = SpreadsheetApp.getActive().getSheetByName('People');
  if (!sh || sh.getRange(1, 1, 1, sh.getLastColumn()).getValues()[0].indexOf('repair from') < 0) return;
  const pool = rows_('People').filter(p => p['repair from'] && GONE.indexOf(String(p.status).toLowerCase()) < 0);
  /* after the pairing day, anyone still waiting for a partner (someone who chose someone new after their friend didn't
     say yes, someone left over on the day, a second piece) is paired the same way, so nobody waits on a person */
  const first = dateStr_(S('first pairing'));
  if (first && today_() > first && PropertiesService.getScriptProperties().getProperty('mainDrawApproved')) {
    const inPool = {};
    pool.forEach(p => inPool[p.id] = 1);
    waitingToPair_().filter(p => !inPool[p.id]).forEach(p => pool.push(p));
  }
  if (!pool.length) return;
  const avoid = {};
  rows_('Pairs').forEach(r => avoid[r['first id'] + '|' + r['second id']] = true);
  const [made, left] = pool.length >= 2 ? makePairs_(pool, avoid, 'far') : [[], pool];
  made.forEach(([a, b]) => {
    const id = createPair_(a, b, a['repair from'] || b['repair from'] || '', 'issued');
    [a, b].forEach(x => { addPairToPerson_(x.id, id, !x['repair from']); if (x['repair from']) set_('People', x, 'repair from', ''); });
    log.push('New partners: ' + a.name + ' (' + a.place + ') and ' + b.name + ' (' + b.place + ')');
  });
  left.forEach(p => log.push('Waiting for a new partner: ' + p.name + ' (' + p.place + ', ' + p.email + '). Pair them by hand if nobody joins the pool soon.'));
  if (made.length) emailNewPairs();
}

/* the score emails after approval go out in batches, every 10 minutes, so a big pairing day never hits Google's limits */
function startScoreSending_() {
  RUN_START = Date.now();
  const sent = emailNewPairs(SEND_BATCH_PAIRS);
  if (rows_('Pairs').some(r => !r.emailed && r.status === 'issued') && !ScriptApp.getProjectTriggers().some(t => t.getHandlerFunction() === 'sendScoresBatch'))
    ScriptApp.newTrigger('sendScoresBatch').timeBased().everyMinutes(10).create();
  return sent;
}

function sendScoresBatch() {
  RUN_START = Date.now();
  emailNewPairs(SEND_BATCH_PAIRS);
  if (!rows_('Pairs').some(r => !r.emailed && r.status === 'issued'))
    ScriptApp.getProjectTriggers().filter(t => t.getHandlerFunction() === 'sendScoresBatch').forEach(t => ScriptApp.deleteTrigger(t));
}

/* the pairing questions email, once to everyone signed up: in batches every 10 minutes until all have it */
function startQuestionsMailing() {
  ensureColumns_('People', ANSWER_COLUMNS);
  PropertiesService.getScriptProperties().setProperty('questionsStarted', new Date().toISOString());
  if (!ScriptApp.getProjectTriggers().some(t => t.getHandlerFunction() === 'sendQuestionsBatch'))
    ScriptApp.newTrigger('sendQuestionsBatch').timeBased().everyMinutes(10).create();
  say_('The pairing questions are going out now, ' + QUESTIONS_BATCH + ' people every 10 minutes. Anyone who signs up from now on answers them straight after signing up instead.');
}

function sendQuestionsBatch() {
  RUN_START = Date.now();
  ensureColumns_('People', ANSWER_COLUMNS);
  const props = PropertiesService.getScriptProperties();
  const people = rows_('People'), byId = {};
  people.forEach(p => byId[p.id] = p);
  const partners = {}, invited = {}, drawPair = {}, friendPairs = friendPairIds_();
  rows_('Pairs').filter(r => ['issued', 'submitted', 'published'].indexOf(String(r.status)) >= 0).forEach(r => {
    [[r['first id'], r['second id']], [r['second id'], r['first id']]].forEach(([me, other]) => {
      if (!byId[other]) return;
      (partners[me] = partners[me] || []).push(byId[other]);
      if (!friendPairs[r.id]) drawPair[me] = true;
    });
  });
  if (SpreadsheetApp.getActive().getSheetByName('Invites'))
    rows_('Invites').filter(r => r.status === 'sent').forEach(r => { (invited[r['from id']] = invited[r['from id']] || []).push(r); });
  const todo = people.filter(p => p.email && !p['questions sent'] && GONE.indexOf(String(p.status).toLowerCase()) < 0);
  let n = 0;
  todo.forEach(p => {
    if (n >= QUESTIONS_BATCH || !inTime_() || quotaLeft_() < 20) return;
    const v = vars_(p), mine = partners[p.id] || [], wants = need_(p) > 0;
    let key = 'questions';
    if (mine.length) {
      key = 'questions paired';
      v.partners = mine.map(x => x.name + ' in ' + x.place).join(' and ');
      v['check in line'] = drawPair[p.id] ? QLINES.checkDraw() : (wants ? QLINES.checkNew() : '');
      v['second duet line'] = wants ? QLINES.second(v['questions link']) : QLINES.note(v['questions link']);
    } else if (invited[p.id]) {
      key = 'questions invited';
      const invs = invited[p.id];
      v.friend = invs.map(r => r['friend name']).join(' and ');
      const two = Number(p.wants) === 2;
      v['invited line'] = two ? QLINES.invitedTwo(v['questions link'])
        : QLINES.invitedOne(v.friend, S('site') + '?n=' + waitKey_(invs[0].token), v['questions link']);
      v['check in line'] = two ? QLINES.checkNew() : QLINES.checkIfNew();
    }
    /* the questions page can't be reached from mainland China, so people there can answer by email */
    const china = String(p.country) === 'China' ? chinaLine_() : '';
    v['china line'] = china;
    if (v['second duet line']) v['second duet line'] += china;
    if (v['invited line']) v['invited line'] += china;
    let stamp = new Date();
    try { send_(key, p.email, v); } catch (e) { stamp = 'failed: ' + String(e.message || e).slice(0, 80); }
    set_('People', p, 'questions sent', stamp);
    n++;
  });
  if (n === todo.length) {
    ScriptApp.getProjectTriggers().filter(t => t.getHandlerFunction() === 'sendQuestionsBatch').forEach(t => ScriptApp.deleteTrigger(t));
    if (!props.getProperty('questionsDone')) {
      props.setProperty('questionsDone', new Date().toISOString());
      const sent = rows_('People').filter(p => p['questions sent'] instanceof Date || /^\d{4}-|\/\d{4}/.test(String(p['questions sent'])) ).length;
      const failed = rows_('People').filter(p => /^failed/.test(String(p['questions sent'])));
      MailApp.sendEmail({ to: S('admin email'), name: S('from name'), subject: 'Sound Maps: the pairing questions have gone to everyone',
        body: 'Sent to ' + sent + ' people. Answers appear on the People tab as they come in.' + (failed.length ? '\n\nThese could not be sent:\n' + failed.map(p => p.name + ' <' + p.email + '>: ' + p['questions sent']).join('\n') : '') });
    }
  }
}

/* once, on the reminder date, to anyone sent the questions who hasn't answered, while sign ups are open */
function questionsReminder_(log) {
  const on = dateStr_(S('questions reminder')), props = PropertiesService.getScriptProperties();
  if (!on || today_() < on || !props.getProperty('questionsStarted') || props.getProperty('questionsReminded') || !signupsOpen_()) return;
  ensureColumns_('People', ANSWER_COLUMNS);
  const todo = rows_('People').filter(p => p.email && p['questions sent'] && !p.answered && !p['questions reminded'] &&
    GONE.indexOf(String(p.status).toLowerCase()) < 0 && need_(p) > 0 && p['pair with'] !== 'friend');
  let n = 0;
  todo.forEach(p => {
    if (!inTime_() || quotaLeft_() < 50) return;
    const rv = vars_(p);
    rv['china line'] = String(p.country) === 'China' ? chinaLine_() : '';
    send_('questions reminder', p.email, rv);
    set_('People', p, 'questions reminded', new Date());
    n++;
  });
  if (n === todo.length) props.setProperty('questionsReminded', today_());
  if (n) log.push('Pairing questions reminder sent to ' + n + ' people');
}

/* reads a whole tab once, changes it in memory and writes it back once: fast enough for hundreds of rows */
function bulk_(name) {
  const sh = sheet_(name), vals = sh.getDataRange().getValues(), head = vals[0], idx = {};
  head.forEach((h, i) => idx[h] = i);
  const col = h => { if (!(h in idx)) throw new Error('Missing column "' + h + '". Run Sound Maps > Set up the sheet again.'); return idx[h]; };
  return {
    byId: id => { const r = vals.find((x, i) => i > 0 && String(x[idx.id]) === String(id)); if (!r) throw new Error(name + ' row ' + id + ' has gone from the sheet'); return r; },
    get: (r, h) => r[col(h)],
    set: (r, h, v) => { r[col(h)] = v; },
    save: () => sh.getRange(1, 1, vals.length, head.length).setValues(vals)
  };
}

/* Run from the script editor: one of each pairing questions email, marked TEST, to Dion's two addresses.
   Uses the "Dion (test)" row's own links, so every link in them works. Nobody else gets anything. */
function sendTestQuestionEmails() {
  const me = rows_('People').find(p => String(p.status) === 'test' && p.key);
  if (!me) throw new Error('No test row with a key on the People tab');
  const base = vars_(me), link = base['questions link'];
  const yes = S('site') + '?n=EXAMPLE';
  const variants = [
    ['questions', {}],
    ['questions paired', { partners: 'Kenji in Kyoto', 'check in line': QLINES.checkNew(), 'second duet line': QLINES.second(link) }],
    ['questions paired', { partners: 'Kenji in Kyoto', 'check in line': '', 'second duet line': QLINES.note(link) }],
    ['questions paired', { partners: 'Kenji in Kyoto', 'check in line': QLINES.checkDraw(), 'second duet line': QLINES.note(link) }],
    ['questions invited', { friend: 'Kenji', 'check in line': QLINES.checkIfNew(), 'invited line': QLINES.invitedOne('Kenji', yes, link) }],
    ['questions invited', { friend: 'Kenji', 'check in line': QLINES.checkNew(), 'invited line': QLINES.invitedTwo(link) }],
    ['questions', { 'china line': chinaLine_() }],
    ['questions reminder', {}],
    ['closed', { partner: 'Kenji', 'score link': S('site') + 'score.html?t=EXAMPLE' }]
  ];
  const names = ['not yet paired', 'paired with a friend, chose a second Duet', 'paired with a friend, one Duet', 'paired by Dyski (alumni or by hand), one Duet',
    'friend not yet said yes, one Duet', 'friend not yet said yes, chose a second Duet', 'in China', 'reminder', 'closed'];
  ['dion@dyski.co', 'dion@dionstar.co.uk'].forEach(to => variants.forEach(([key, extra], i) => {
    const t = emailRows_()[key], v = Object.assign({}, base, { 'china line': '' }, extra);
    const marked = fill_(t.body, v).replace(/\n{3,}/g, '\n\n'), msg = { to: to, name: S('from name'), replyTo: S('reply to'), subject: '[TEST: ' + names[i] + '] ' + fill_(t.subject, v), body: plain_(marked) };
    if (HTML_EMAILS.indexOf(key) >= 0) msg.htmlBody = html_(marked);
    MailApp.sendEmail(msg);
  }));
}

/* the questions written out in the email, for people the questions page can't reach (mainland China) */
function chinaLine_() {
  const list = opts => opts.map(o => '   ' + o).join('\n');
  return "\n\nIf the page doesn't open where you are, just reply to this email with your answers. You can leave any question blank:\n\n" +
    '1. Which is closest to where you are with your music or sound right now? Tick any that fit.\n' + list(EXPERIENCE_OPTIONS) + '\n\n' +
    '2. What do you mostly make? Tick one or two.\n' + list(MAKES_OPTIONS) + '\n\n' +
    '3. Thinking about what you make (question 2), who would you like to be paired with?\n' + list(PARTNER_OPTIONS) + '\n\n' +
    '4. What would you like to get out of your Duet?\n\n' +
    'Anything else we should know? For example, if you chose two Duets.';
}
