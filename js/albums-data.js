// Albums page, newest first. Covers live in images/albums, named by the first 8 characters of their old Cargo id.
const F = (id) => `images/albums/${id.slice(0,8)}-${id.split('/').pop()}`;
window.ALBUMS = [
  {
    label: "Sound Maps | Duets", title: "January 2027",
    place: "", dates: "Made 4 January to 1 February 2027. Released February 2027",
    text: ["Pieces made by pairs of musicians and sound artists in different parts of the world, each pair working from one graphic score drawn from maps of both their places. Free to download."],
    link: "./#takepart", linkText: "Sign up for January",
    url: "https://dyski.bandcamp.com/", id: "", soon: ""
  },
  {
    label: "Sound Maps 3", title: "Sound Maps, Toronto",
    place: "Gibraltar Point Centre for the Arts, Toronto Island", dates: "Recorded 2–6 March 2026. Released 15 April 2026",
    cover: F("fd2a6f4ddaa99e9d33274a577c36660d5a74656fa7cb06e5968e70baa82a79bc/SoundMaps-Toronto.jpg"),
    text: [
      "An album made in one week on Toronto Island. A short computer script generated the marks, track names and coded descriptions, and a pen plotter drew them onto maps of the island around the arts centre. Players adapted their scores as they saw fit.",
      "Individuals and small groups then interpreted them with field recordings, singing, tape loops, modular synths and other instruments, using the sound of the island itself as a starting point.",
      "Pay what you want on Bandcamp. Every penny goes to Dyski Access CIC, towards free places on music residencies for people who otherwise couldn't come."
    ],
    credits: [["Players", "Dune Desormeaux, Hugo Lindgren, Tyler Ball, Ken Little, Keelyn Szederkenyi, Teddy Hunter, JP King, Gabe De Oliveira, Hudson Kwantes, Arun Chaudhuri, Pete Latshaw, Kirk Eaton, Husna Farooqui, Kenneth Emig, Phil Miller, Marc Sullivan"],
              ["With support from", "Tom Whitwell and Dion Star"],
              ["Mastered by", "Phil Miller (nauticalartifacts)"],
              ["Funded by", "Responsive Ecologies Lab at Toronto Metropolitan University, Designing Sound Futures at York University, and Building Access in Music Making at Western University"]],
    photos: ["7c648ce4ffbf870549d7d948b7682faf5c2a946909c1f47ae441f7bb07186b4d/004-d762a.jpg","116830121fc4d8cbca737983c9d85774a65411b61a8aad03130ab17c775d6b32/IMG_8667.JPG","ad21598a707540671d8d71fe68349b7ec8dd29df27383aa8560229d2aab510d0/003-aad12.jpg","63fd6da79b4e6bf3986f9e579ed1198115c9f0c0ce8c512ec3e52c1ffda5329c/IMG_1460.jpg","97735a3010503c29b7bfb6ee7ec6e17d27b4bb6b7101ec87fc62904db0f7da3b/IMG_1491.jpg","f3e59370904f5ec17e3a64890bec0ad351542887be25d270050c916c8e2a2cc8/005-bca4c.jpg"],
    url: "https://dyski.bandcamp.com/", id: "3348224861"
  },
  {
    label: "Sound Maps 2", title: "Two",
    place: "Calamansac, Helford River, Cornwall", dates: "Recorded 26 April to 1 May 2025. Released 30 May 2025",
    cover: F("5115a429862b084e133b1f57995d752db96410a56b25b6d776bc0a9fad6c9576/Sound-maps-2.jpg"),
    text: [
      "The second Sound Maps residency, back on the Helford. A computer script generated the marks and track names, and a pen plotter drew them onto a map of the estuary around the residency.",
      "Individuals and small groups interpreted the scores with field recordings, singing, tape loops, modular synths and other instruments."
    ],
    credits: [["Players", "Aidan O'Brien, Adrien Capozzi, Alex Breuer, Dan DeLuca, David Stelfox, Georgie West, Hanna Kops, Hannah de Oliveira Whitlock, Joshua Rodenberg, Matt Eris, Matthew Mills, Merlin Goldman, Oren Velasquez Hirtenstein, Sacha Marson"],
              ["With support from", "Tom Whitwell, Dion Star and Florence Sinnett"]],
    photos: ["5611f2779212f40635f4af4b466e6e034f2e8bba6405d8c0e1eac3c92b428e8c/Sound-Maps-2025-120-2.jpg"],
    url: "https://dyski.bandcamp.com/album/port-navas-sessions-sound-maps-two", id: "1246422755"
  },
  {
    label: "Sound Maps 1", title: "Port Navas Sessions: Sound Maps",
    place: "Calamansac, Helford River, Cornwall", dates: "Recorded 13–18 April 2024. Released 26 April 2024",
    cover: F("7f2de16c2dfc0fadd3926374d303a23c3c8b0ceb7b177aedcb989049f6f7822c/SoundMaps-AlbumCover.jpg"),
    text: [
      "The first Sound Maps. A computer script generated the marks and track names, and a pen plotter drew them onto a map of the Helford River estuary around the residency.",
      "Each group worked outside the studio, recording in the places the score pointed to, and had just over 24 hours to record up to six tracks."
    ],
    credits: [["Calamansac", "Alisa Chekh, Douglas Murray, James Robinson"], ["Sanav Torp", "Bruce Magill"],
              ["Intersection", "Paul Hadfield, Sara Wolff, Aidan O'Brien, Jess Borders, Joaquin Freccia"],
              ["Duolian", "David Miller"], ["Traversing", "Paul Ridout"], ["INAT", "Aleksandra Peljin"]],
    also: [["Sine Wave Portraits", "https://dyski.bandcamp.com/album/port-navas-sessions-sine-wave-portraits"], ["Dyski Orchestra", "https://dyski.bandcamp.com/album/port-navas-sessions-dyski-orchestra"]],
    photos: ["a306b09ea59b9c73cdb1a587605a8c52e4fff6b086b1fdd060f16ca597e278c1/Calamansac.jpg","a90e2d50ae782b5413bbfc0e47e9571d9296ffae12640a152326ad218ba9a6cc/Intersection.jpg","efb841010bf608eb3899ad3a4fc7782c8f58f9a4c9f737ea90f653956bdc24e7/Duolian.jpg","ea1db6bdceebdc965b39b8710239c3b295a275e251dd313cf1160c235072f88f/751A1466.jpg","3c6cdba9642a537934bb87f523c9f021e300d2efda2c62202e559fba5bf10960/TRAVERSING.jpg","505214d8d00c21004d9b17ee712784959d48466e82bf64c1bfd873aab00f78b6/INAT.jpg","5061fc18c3377e6dc0842d8849032f19467304c0805f55baf3c0353bf899e3e9/751A0969.jpg"],
    url: "https://dyski.bandcamp.com/album/port-navas-sessions-sound-maps", id: "2529324769"
  }
];
