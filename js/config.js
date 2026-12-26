/* Dyski Sound Maps: settings you may need to change.
   After you deploy the Apps Script (see README.md), paste its web app address into API_URL.
   While API_URL is empty the site runs in demo mode with sample tracks and eight test places. */
window.SOUNDMAPS = {
  API_URL: "https://script.google.com/macros/s/AKfycbxBUC5Yc12bLglLq6JNjQYHJZmyC9pev7zUZiz4nFno0TdRfAO8ibn3YQdh0tLueKW5/exec",
  SITE_URL: "https://soundmaps.dyski.co/",
  BANDCAMP_ALBUM_URL: "https://dyski.bandcamp.com/",
  BANDCAMP_ALBUM_NAME: "Dyski Sound Maps",
  CONTACT_EMAIL: "hello@dyski.co",
  /* The dates shown under the intro. The Settings tab in the Sheet overrides these once the Apps Script is updated. */
  ROUND: { signupsClose: "3 January 2027", firstPairs: "Monday 4 January", weeks: 4, launch: "February 2027", list: (window.DYSKI_URL||"https://dyski.co")+"/Subscribe" }
};
