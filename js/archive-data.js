// Graphic scores archive data. Notes are our own words. Each score links to the source
// its picture and information came from; pictures are credited there and shown for study.
const C = "https://commons.wikimedia.org/wiki/File:";
const T = "https://thumb.wikimedia.org/wikipedia/commons/thumb/";

window.SCORES = [
  // Before 1900
  {who:"Monks of St Gall", title:"Neumes for the Christmas Mass", themes:["page","beyond"], year:1000, yearText:"10th–11th century",
   note:"Before notes sat on lines, singers used neumes: small hooks, dots and strokes over the words that show a melody rising or falling. They remind you of a tune you have already learned by ear rather than spelling out each pitch, which is close to how many graphic scores work now.",
   credit:"St Gallen, Stiftsbibliothek, Cod. 342, p. 120.",
   go:"Read about neumes in Basel University's From Ink to Sound course", link:"https://tales.nmc.unibas.ch/en/from-ink-to-sound-32/from-sound-to-ink-early-forms-of-musical-notation-188/visualising-music-942", where:"University of Basel",
   img:{src:"https://tales.nmc.unibas.ch/media/markdownx/201b4555-068c-4006-af04-f2f64b1d519d.jpg", page:"https://tales.nmc.unibas.ch/en/from-ink-to-sound-32/from-sound-to-ink-early-forms-of-musical-notation-188/visualising-music-942", from:"University of Basel, From Ink to Sound", lic:"public domain manuscript"}},
  {who:"Jacob Senleches", title:"La harpe de melodie", themes:["page"], year:1395, yearText:"c. 1390s",
   note:"A song written on staves drawn as the strings of a harp, with the frame and pillar of the instrument around them. The picture and the music are one object.",
   credit:"Newberry Library, Chicago.",
   go:"Read about this kind of eye music at WFMT", link:"https://www.wfmt.com/2017/07/17/heart-shaped-score-just-might-make-fall-love-medieval-music/", where:"WFMT"},
  {who:"Baude Cordier", title:"Belle, bonne, sage", themes:["page"], year:1400, yearText:"c. 1400",
   note:"A New Year love song written out in the shape of a heart, with red notes marking changes of rhythm. The words even offer the song to the listener inside the singer's heart, so the shape is part of what it says.",
   credit:"Chantilly Codex, Musée Condé, Chantilly.",
   go:"Read about the heart shaped score at WFMT", link:"https://www.wfmt.com/2017/07/17/heart-shaped-score-just-might-make-fall-love-medieval-music/", where:"WFMT",
   img:{src:T+"0/09/CordierColor.jpg/500px-CordierColor.jpg", page:C+"CordierColor.jpg", lic:"public domain work, scan CC BY-SA 3.0"}},
  {who:"Baude Cordier", title:"Tout par compas suy composés", themes:["page"], year:1401, yearText:"c. 1400",
   note:"A canon written on circles of stave, so the music goes round and round. The words say it was composed with a compass.",
   credit:"Chantilly Codex, Musée Condé, Chantilly.",
   go:"See how both Cordier songs are read at teoria.com", link:"https://teoria.com/en/articles/cordier/", where:"teoria.com",
   img:{src:T+"5/51/Cordier_circular_canon.gif/500px-Cordier_circular_canon.gif", page:C+"Cordier_circular_canon.gif", lic:"public domain"}},

  // 1900 to 1949
  {who:"Luigi Russolo", title:"Risveglio di una città", themes:["page","machine"], year:1914, yearText:"1913–14",
   note:"Russolo built noise machines he called intonarumori and wrote this for them. Each stave is a family of noises, and thick lines climb and fall to show pitch sliding rather than stepping. Only the opening bars survive, printed in the magazine Lacerba in 1914. The machines were lost in the Second World War.",
   credit:"Luigi Russolo. Getty Research Institute, Jean Brown Papers.",
   go:"See it in the Getty Scores Project", link:"https://www.getty.edu/publications/scores/object-index/002/", where:"Getty",
   img:{src:"https://www.getty.edu/publications/scores/_assets/images/figures/thumbnails/r34134_86_s1483_annoiii_n5_001-002_th.jpg", page:"https://www.getty.edu/publications/scores/object-index/002/", from:"Getty Scores Project", lic:"public domain"}},
  {who:"Erik Satie", title:"Sports et divertissements", themes:["page","words"], year:1914, yearText:"1914, published 1923",
   note:"Twenty tiny piano pieces about bathing, golf, tango and flirting. Each one is printed from Satie's own handwriting next to a short prose poem of his and a picture by Charles Martin, so you read music, words and image as one page.",
   credit:"Erik Satie and Charles Martin. Royal Ontario Museum Library and Archives.",
   go:"Read the Royal Ontario Museum's blog on its copy", link:"https://www.rom.on.ca/blogs/sports-et-divertissements-unique-resource-researchers-design-history", where:"Royal Ontario Museum",
   img:{src:"https://www.rom.on.ca/sites/default/files/styles/fixed_width_2x_770xauto/public/imce/rom2017_15496_2.jpg.webp?itok=nzoSZzbJ", page:"https://www.rom.on.ca/blogs/sports-et-divertissements-unique-resource-researchers-design-history", from:"Royal Ontario Museum", lic:"public domain", cap:"Satie's preface, in his own hand."}},
  {who:"Erwin Schulhoff", title:"In futurum", themes:["page"], year:1919, yearText:"1919",
   note:"A movement made entirely of rests, with odd time signatures and expressive markings drawn over the silence. A silent score, three decades before Cage.",
   credit:"Erwin Schulhoff, from Fünf Pittoresken.",
   go:"See the Fünf Pittoresken on IMSLP", link:"https://imslp.org/wiki/5_Pittoresken_(Schulhoff,_Erwin)", where:"IMSLP",
   img:{src:T+"c/c6/Erwin_Schulhoff_-_In_Futurum_-_rests_%28original%29.jpg/500px-Erwin_Schulhoff_-_In_Futurum_-_rests_%28original%29.jpg", page:C+"Erwin_Schulhoff_-_In_Futurum_-_rests_(original).jpg", lic:"public domain"}},
  {who:"Arseny Avraamov", title:"Ornamental sound", themes:["machine"], year:1930, yearText:"1930–34",
   note:"Avraamov and his team drew patterns straight onto the soundtrack strip of a film, so a drawing played back through the projector as sound. More than two thousand metres of it were made between 1930 and 1934. At almost the same moment in Berlin, Oskar Fischinger was trying the same idea, which is why the two look so alike.",
   credit:"Arseny Avraamov, with Nikolai Voinov and others, Moscow.",
   go:"Read about it and watch an example at Open Culture", link:"https://www.openculture.com/2016/10/watch-soviet-avant-garde-composers-create-synthesizer-music-with-hand-drawn-animations-1934.html", where:"Open Culture",
   img:{src:T+"b/b1/Avraamov_Arseny_1930-31_film_sound.jpg/500px-Avraamov_Arseny_1930-31_film_sound.jpg", big:T+"b/b1/Avraamov_Arseny_1930-31_film_sound.jpg/960px-Avraamov_Arseny_1930-31_film_sound.jpg", page:C+"Avraamov_Arseny_1930-31_film_sound.jpg", lic:"public domain", cap:"Avraamov's hand drawn ornamental sound, 1930–31."}},
  {who:"Percy Grainger", title:"Free Music", themes:["machine","page"], year:1935, yearText:"1935–50s",
   note:"Grainger wanted melodies that glide freely across any pitch, which no player or stave could manage. With the physicist Burnett Cross he drew the music on graph paper and built machines from rollers, reeds and paper to play it.",
   credit:"Percy Grainger and Burnett Cross. Grainger Museum, University of Melbourne.",
   go:"Visit the Grainger Museum's Experiments in Freedom", link:"https://grainger.unimelb.edu.au/whats-on/exhibitions/experiments-in-freedom", where:"Grainger Museum",
   img:{src:"images/scores/percy-grainger-free-music-display-legend-sm.jpg", big:"images/scores/percy-grainger-free-music-display-legend.jpg", page:"https://storeroom.its.unimelb.edu.au/umc/grainger?record=ecatalogue.402816", from:"Grainger Museum, University of Melbourne", lic:"courtesy of the Grainger Museum, University of Melbourne", cap:"Grainger Museum display legend: Free Music, which Grainger created for the Museum."},
   more:[{src:"images/scores/percy-grainger-first-cut-1953.jpg", cap:"First cut (large reed tone-tool), 5 February 1953."}]},

  // 1950s
  {who:"Morton Feldman", title:"Projection 1", themes:["page"], year:1950, yearText:"1950",
   note:"For solo cello. Boxes on a grid tell you high, middle or low, and how long; the exact note is yours to choose. One of the first scores to leave pitch open on purpose.",
   credit:"Morton Feldman. Edition Peters.",
   go:"Read Henry Brewer's post on graphic scores and improvisation", link:"https://henrybrewer.myblog.arts.ac.uk/2022/04/29/hgkjs/", where:"Henry Brewer's blog"},
  {who:"Earle Brown", title:"December 1952", themes:["page"], year:1952, yearText:"1952",
   note:"A single page of black rectangles of different lengths and thicknesses, floating on white. The player can read it from any side and in any direction.",
   credit:"Earle Brown, from Folio. Getty Research Institute, David Tudor Papers.",
   go:"See it in the Getty Scores Project", link:"https://www.getty.edu/publications/scores/object-index/301/", where:"Getty",
   img:{src:"https://www.getty.edu/publications/scores/_assets/images/figures/thumbnails/r2014200_980039_b170_f1_033_th.jpg", page:"https://www.getty.edu/publications/scores/object-index/301/", lic:"shown for study", from:"Getty Scores Project"}},
  {who:"Morton Feldman", title:"Intersection 3", themes:["page"], year:1953, yearText:"1953",
   note:"For piano, on graph paper. Each box gives a register and a number of keys to press at once, and the pianist picks which ones.",
   credit:"Morton Feldman. Edition Peters.",
   go:"See it in the Getty Scores Project", link:"https://www.getty.edu/publications/scores/object-index/019/", where:"Getty"},
  {who:"Karlheinz Stockhausen", title:"Studie II", themes:["machine","page"], year:1954, yearText:"1954",
   note:"The first electronic score ever published. Grey blocks show mixtures of sine tones, with pitch above, loudness below and time measured in centimetres of tape, so the score is also a recipe for building the piece again with a generator, scissors and glue.",
   credit:"Karlheinz Stockhausen. Universal Edition.",
   go:"Read about it at Stockhausen: Sounds in Space", link:"https://stockhausenspace.blogspot.com/2014/12/opus-3-studie-i-studie-ii-and-etude.html", where:"Stockhausen: Sounds in Space"},
  {who:"Daphne Oram", title:"Oramics", themes:["machine"], year:1957, yearText:"1957 onwards",
   note:"Oram drew shapes onto strips of 35mm film, and her machine read them as pitch, volume and tone. The drawing was the score and the instrument at once.",
   credit:"Daphne Oram Collection, Goldsmiths, University of London. Photo: Kevan Davis, Science Museum.",
   go:"Read about Oramics at the Daphne Oram Trust", link:"https://www.daphneoram.org/?p=4561", where:"Daphne Oram Trust",
   img:{src:T+"c/c8/Oramics_Machine_-_details_1.jpg/500px-Oramics_Machine_-_details_1.jpg", page:C+"Oramics_Machine_-_details_1.jpg", lic:"photo CC BY 2.0"}},
  {who:"John Cage", title:"Concert for Piano and Orchestra", themes:["page"], year:1958, yearText:"1957–58",
   note:"The piano part has 63 pages using 84 different kinds of notation, and the pianist can play any of it, all of it or none of it.",
   credit:"John Cage. Edition Peters. Getty Research Institute, David Tudor Papers.",
   go:"See Tudor's copy in the Getty Scores Project", link:"https://www.getty.edu/publications/scores/object-index/068/", where:"Getty"},
  {who:"György Ligeti and Rainer Wehinger", title:"Artikulation, listening score", themes:["page","machine"], year:1958, yearText:"1958 / 1970",
   note:"Ligeti's tape piece came first. Years later Wehinger drew a colour score to follow while you listen, with a key of shapes for each kind of sound. Try it with the recording and see how quickly your eyes learn to hear.",
   credit:"Rainer Wehinger. Schott Music.",
   go:"Read Tom Phillips on graphic scores in the Guardian", link:"https://www.theguardian.com/music/2013/oct/07/graphic-music-scores-playing-pictures-tom-phillips", where:"The Guardian"},
  {who:"Sylvano Bussotti", title:"Five Piano Pieces for David Tudor", themes:["page"], year:1959, yearText:"1959",
   note:"Bussotti drew over old drawings of his own with staves, so lines of music tangle into lines of ink. Tudor had to decide what was a note and what was a picture.",
   credit:"Sylvano Bussotti. Getty Research Institute, David Tudor Papers.",
   go:"See Tudor's copy in the Getty Scores Project", link:"https://www.getty.edu/publications/scores/object-index/162/", where:"Getty",
   img:{src:"https://www.getty.edu/publications/scores/_assets/images/figures/thumbnails/gri_980039_b174_f02_001_mm_th.jpg", page:"https://www.getty.edu/publications/scores/object-index/162/", from:"Getty Scores Project", lic:"shown for study"}},
  {who:"John Cage", title:"Water Walk", themes:["words","beyond"], year:1959, yearText:"1959",
   note:"A floor plan of objects, a bathtub, a pressure cooker, a rubber duck, a piano, and a list of actions timed in seconds. Cage performed it on American television in 1960 and the audience laughed all the way through, which he said he preferred to tears.",
   credit:"John Cage. Edition Peters.",
   go:"Read School of Noise's introduction to graphic scores", link:"https://schoolofnoise.com/global-graphic-score-project/what-are-graphic-scores/", where:"School of Noise"},

  // 1960s
  {who:"Christian Wolff", title:"Duet I", themes:["together"], year:1960, yearText:"1960",
   note:"Wolff's scores give players cues to listen for rather than times to keep: you start, stop or change when you hear the other person do something. The music is in the listening between you.",
   credit:"Christian Wolff. C.F. Peters. Getty Research Institute, David Tudor Papers.",
   go:"See it in the Getty Scores Project", link:"https://www.getty.edu/publications/scores/object-index/313/", where:"Getty",
   img:{src:"https://www.getty.edu/publications/scores/_assets/images/figures/thumbnails/r2013738_980039_b12_f24_001_th.jpg", page:"https://www.getty.edu/publications/scores/object-index/313/", from:"Getty Scores Project", lic:"shown for study"}},
  {who:"Toshi Ichiyanagi", title:"Music for Electric Metronome", themes:["page","machine"], year:1960, yearText:"1960",
   note:"A drawn score of lines and numbers for players working electric metronomes. How to read it is left to them, so every performance ticks differently.",
   credit:"Toshi Ichiyanagi. The Museum of Modern Art, New York.",
   go:"See it at MoMA", link:"https://www.moma.org/collection/works/127398", where:"MoMA",
   img:{src:"https://www.moma.org/media/W1siZiIsIjI0NjY0NCJdLFsicCIsImNvbnZlcnQiLCItcXVhbGl0eSA5MCAtcmVzaXplIDE1MzZ4MTUzNlx1MDAzZSJdXQ.jpg?sha=fa4202b54f8f3edb", page:"https://www.moma.org/collection/works/127398", from:"MoMA", lic:"shown for study"}},
  {who:"George Brecht", title:"Drip Music (Drip Event)", themes:["words"], year:1962, yearText:"1959–62",
   note:"A card that reads, more or less, a source of dripping water and an empty vessel are arranged so that the water falls into the vessel. Anyone can do it, anywhere, and it has been done in kitchens, gardens and concert halls ever since.",
   credit:"George Brecht. Getty Research Institute.",
   go:"See it in the Getty Scores Project", link:"https://www.getty.edu/publications/scores/object-index/366/", where:"Getty"},
  {who:"Nam June Paik", title:"Symphony for 20 Rooms", themes:["place","words"], year:1961, yearText:"1961",
   note:"A plan for a symphony spread across twenty rooms, each with its own sounds, smells, things to see and things to do. In Paik's earlier action music the sound came at the audience; here the audience moves through the music instead of sitting still.",
   credit:"Nam June Paik. English version of the 1961 score, published in Source, no. 11, 1974. San Francisco Museum of Modern Art Library and Archives.",
   go:"See it on the Nam June Paik: The Future Is Now site", link:"https://namjunepaik.netlify.app/artwork-archival-highlights/sinfonie-for-20-rooms/", where:"Nam June Paik: The Future Is Now",
   img:{src:"https://www.datocms-assets.com/55295/1647855983-paik_sinfonie.jpg?w=600", big:"https://www.datocms-assets.com/55295/1647855983-paik_sinfonie.jpg?w=1200", page:"https://namjunepaik.netlify.app/artwork-archival-highlights/sinfonie-for-20-rooms/", from:"Nam June Paik: The Future Is Now", lic:"shown for study"}},
  {who:"Benjamin Patterson", title:"Pond", themes:["together","words"], year:1962, yearText:"1962",
   note:"A grid is marked on the floor and wind up toy frogs are set loose on it. When a frog lands on a player's square, that player makes their sound. Patterson, a double bassist, made playful scores like this that hand the timing to chance and to the room.",
   credit:"Benjamin Patterson. Getty Research Institute.",
   go:"See it in the Getty Scores Project", link:"https://www.getty.edu/publications/scores/object-index/216/", where:"Getty",
   img:{src:"https://www.getty.edu/publications/scores/_assets/images/figures/thumbnails/p27023_890164_b39_i_39_32_pond_1_th.jpg", page:"https://www.getty.edu/publications/scores/object-index/216/", from:"Getty Scores Project", lic:"shown for study"}},
  {who:"George Brecht", title:"Water Yam", themes:["words"], year:1963, yearText:"1963",
   note:"A box of printed cards, each with a short event score. You pick one out and do what it says, or just read it and notice the world doing it for you.",
   credit:"George Brecht. Fluxus Editions. Getty Research Institute.",
   go:"See it in the Getty Scores Project", link:"https://www.getty.edu/publications/scores/object-index/348/", where:"Getty"},
  {who:"Cornelius Cardew", title:"Treatise", themes:["page","together"], year:1963, yearText:"1963–67",
   note:"193 pages of lines, circles, numbers and shapes, with a blank stave running along the bottom. There are no instructions, so every group has to agree what it means.",
   credit:"Cornelius Cardew. Edition Peters.",
   go:"Read Tom Phillips on graphic scores in the Guardian", link:"https://www.theguardian.com/music/2013/oct/07/graphic-music-scores-playing-pictures-tom-phillips", where:"The Guardian"},
  {who:"Yoko Ono", title:"Grapefruit", themes:["words"], year:1964, yearText:"1964",
   note:"A small square book of more than 150 instruction pieces, sorted into music, painting, event, poetry and object. Many can only be done in your head. Ono published it herself in Tokyo in an edition of 500.",
   credit:"Yoko Ono. Wunternaum Press, Tokyo. The Museum of Modern Art Library.",
   go:"Read MoMA's post on Grapefruit", link:"https://www.moma.org/explore/inside_out/2015/07/15/happy-belated-birthday-to-yoko-onos-grapefruit/", where:"MoMA",
   img:{src:"https://www.moma.org/wp/inside_out/wp-content/uploads/2015/07/Grapefruit_Collecting-Piece.jpg", page:"https://www.moma.org/explore/inside_out/2015/07/15/happy-belated-birthday-to-yoko-onos-grapefruit/", from:"MoMA", lic:"© Yoko Ono, shown for study", cap:"Collecting Piece II and III, 1963, from Grapefruit."}},
  {who:"Mieko Shiomi", title:"Spatial Poem", themes:["words","place"], year:1965, yearText:"1965–75",
   note:"Shiomi posted event scores to people around the world, asked them to do them where they were and write back, then gathered the replies. The first set was shown on a world map. A clear ancestor of Sound Maps.",
   credit:"Mieko Shiomi. Fluxus. Getty Research Institute.",
   go:"See it in the Getty Scores Project", link:"https://www.getty.edu/publications/scores/object-index/525/", where:"Getty",
   img:{src:"https://www.getty.edu/publications/scores/_assets/images/figures/posters/sequences--525-SpatialPoem_001.jpg", page:"https://www.getty.edu/publications/scores/object-index/525/", from:"Getty Scores Project", lic:"shown for study"}},
  {who:"Cathy Berberian", title:"Stripsody", themes:["page"], year:1966, yearText:"1966",
   note:"A piece for solo voice built from comic strip sound effects, drawn as cartoons along three lines for high, middle and low. Drawings by Eugenio Carmi. A good one to try out loud with a group.",
   credit:"Cathy Berberian, with Eugenio Carmi. C.F. Peters.",
   go:"Read School of Noise's introduction to graphic scores", link:"https://schoolofnoise.com/global-graphic-score-project/what-are-graphic-scores/", where:"School of Noise"},
  {who:"Wadada Leo Smith", title:"Ankhrasmation", themes:["together"], year:1967, yearText:"1967 onwards",
   note:"Smith's own language of colour, shape and line for improvising musicians, which he has kept developing for decades. The scores are shown as artworks too.",
   credit:"Wadada Leo Smith. Music of the Spheres 2 Horizontal and Vertical Forms, The Dream (2008).",
   go:"Visit Wadada Leo Smith's website", link:"https://www.wadadaleosmith.com/", where:"Wadada Leo Smith",
   img:{src:"images/scores/wadada-leo-smith-the-dream-2008-sm.jpg", big:"images/scores/wadada-leo-smith-the-dream-2008.jpg", page:"https://www.wadadaleosmith.com/", lic:"shared with permission of Wadada Leo Smith", from:"Wadada Leo Smith", cap:"Music of the Spheres 2 Horizontal and Vertical Forms, The Dream (2008)."}},
  {who:"Alison Knowles", title:"Journal of the Identical Lunch", themes:["words","beyond"], year:1968, yearText:"1968–69",
   note:"Knowles ate the same lunch at the same New York diner day after day: a tuna fish sandwich on wheat toast with lettuce and butter, no mayo, and a cup of soup or a glass of buttermilk. She turned it into a score anyone can perform, and friends wrote down what happened when they did.",
   credit:"Alison Knowles. Getty Research Institute.",
   go:"See it in the Getty Scores Project", link:"https://www.getty.edu/publications/scores/object-index/482/", where:"Getty",
   img:{src:"https://www.getty.edu/publications/scores/_assets/images/figures/thumbnails/community_28042336_199_th.jpg", page:"https://www.getty.edu/publications/scores/object-index/482/", from:"Getty Scores Project", lic:"shown for study"}},
  {who:"Tom Phillips", title:"Irma", themes:["words","page"], year:1969, yearText:"1969",
   note:"An opera made from fragments of a Victorian novel, the same book Phillips painted over to make A Humument. Performers piece the fragments together like shards of a pot.",
   credit:"Tom Phillips. Score held at the Altmann Museum, Vaduz.",
   go:"See Irma on Tom Phillips's website", link:"https://www.tomphillips.co.uk/works/music/9207-irma", where:"Tom Phillips"},

  // 1970s
  {who:"Roman Haubenstock-Ramati", title:"Konstellationen", themes:["page"], year:1971, yearText:"1971",
   note:"Twenty five sheets of drawn shapes that work like a mobile: players move through them in their own order and timing, so the piece is never the same twice. Haubenstock-Ramati thought the drawing itself should lead the sound.",
   credit:"Roman Haubenstock-Ramati. Cover of the Kairos recording by Klangforum Wien, drawing by the composer, 1971.",
   go:"Read about Konstellationen at Percorsi Musicali", link:"https://www.percorsimusicali.eu/2016/06/21/roman-haubenstock-ramati-konstellationen/", where:"Percorsi Musicali"},
  {who:"Pauline Oliveros", title:"Sonic Meditations", themes:["words","together","place"], year:1971, yearText:"1970–74",
   note:"Twenty five short text pieces for anyone, with or without musical training, about paying attention to sound together. Some take a minute, some an afternoon. They grew into what Oliveros called Deep Listening.",
   credit:"Pauline Oliveros. Pictured: the 50th anniversary edition.",
   go:"Read about the 50th anniversary edition at Cafe OTO", link:"https://www.cafeoto.co.uk/events/sonic-meditations-50th-anniversary/", where:"Cafe OTO",
   img:{src:"https://media.cafeoto.co.uk/_versions/images/SM-Cover-forDistro_grayscale.jpg?ts=1673973007", page:"https://www.cafeoto.co.uk/events/sonic-meditations-50th-anniversary/", from:"Cafe OTO", lic:"shown for study", cap:"Cover of the 50th anniversary edition."}},
  {who:"Bob Cobbing", title:"Beethoven Today", themes:["words","page"], year:1971, yearText:"1970–71",
   note:"Cobbing typed, printed and photocopied poems until the letters broke apart, then performed them as scores, reading the texture of the page out loud. He wanted every visual poem to be something you could perform.",
   credit:"Bob Cobbing. Writers Forum.",
   go:"Read Robert Sheppard on Cobbing's sound and visual poetry", link:"https://robertsheppard.blogspot.com/2005/03/robert-sheppard-bob-cobbing-and.html", where:"Robert Sheppard's blog",
   img:{src:"https://live.staticflickr.com/8364/8339054848_ef2cfbab70_z.jpg", big:"https://live.staticflickr.com/8364/8339054848_ef2cfbab70_b.jpg", page:"https://www.flickr.com/photos/26265986@N00/8339054848", lic:"CC BY-NC-ND 2.0", from:"Flickr, gilliflower"}},
  {who:"José Maceda", title:"Ugnayan", themes:["place","together","machine"], year:1974, yearText:"1974",
   note:"Music for twenty radio stations. At 6pm on New Year's Day 1974, Manila's stations each played one of twenty recorded layers of traditional instruments and voices, and people gathered in parks and plazas with transistor radios, so the piece was mixed in the open air by whoever turned up. It was backed by the Marcos government, which makes it uneasy as well as extraordinary.",
   credit:"José Maceda. UP Center for Ethnomusicology, Quezon City. Press clippings courtesy of the UP Center for Ethnomusicology, via Asia Art Archive.",
   go:"Read Maceda's own account at the Atmospheres project", link:"https://atmospheres.upethno.upd.edu.ph/", where:"UP Center for Ethnomusicology",
   img:{src:"https://lh3.googleusercontent.com/ci/AL18g_QOn0bKFqu69Tx1H-_4jqDSBQMRtpAnV_5Kc9XPZUvt3isrD2J5E0nX1Ef_AYuSF1kcD6xtVrM=w600", big:"https://lh3.googleusercontent.com/ci/AL18g_QOn0bKFqu69Tx1H-_4jqDSBQMRtpAnV_5Kc9XPZUvt3isrD2J5E0nX1Ef_AYuSF1kcD6xtVrM=w1200", page:"https://artsandculture.google.com/asset/ugnayan-1974-press-clippings-from-various-journals-in-the-philippines-jos%C3%A9-maceda/MAHggsSMYU1JIw", from:"Asia Art Archive", lic:"shown for study", cap:"Press clippings about Ugnayan from Philippine papers, 1974."}},
  {who:"Hildegard Westerkamp", title:"Soundwalking", themes:["place","words"], year:1974, yearText:"1974",
   note:"A listening walk around Queen Elizabeth Park in Vancouver, with seven numbered stops on a hand drawn map. At each one the walker is asked to listen closely: to the city from the parking lot, to the fountains, to Henry Moore's Knife Edge with an ear pressed to the metal, to the echo in the quarry and to the creek, then to ask whether the park sounds as good as it looks.",
   credit:"Hildegard Westerkamp. First published in Sound Heritage, Volume III, Number 4, 1974.",
   go:"Visit Hildegard Westerkamp's website", link:"https://www.hildegardwesterkamp.ca/", where:"Hildegard Westerkamp",
   img:{src:"images/scores/hildegard-westerkamp-queen-elizabeth-park-soundwalk-1974-sm.jpg", big:"images/scores/hildegard-westerkamp-queen-elizabeth-park-soundwalk-1974.jpg", page:"https://www.hildegardwesterkamp.ca/", lic:"shared with permission of Hildegard Westerkamp", from:"Hildegard Westerkamp", cap:"Map for the Queen Elizabeth Park soundwalk, scanned from the original."}},
  {who:"Allan Kaprow", title:"7 Kinds of Sympathy", themes:["together","words"], year:1976, yearText:"1976",
   note:"One of the booklets Kaprow wrote for his Activities: plain instructions for two people to carry out on their own, with no audience, copying and answering each other's actions. The score is for the people doing it, not for anyone watching.",
   credit:"Allan Kaprow. Getty Research Institute.",
   go:"See it in the Getty Scores Project", link:"https://www.getty.edu/publications/scores/object-index/630/", where:"Getty",
   img:{src:"https://www.getty.edu/publications/scores/_assets/images/figures/thumbnails/r2013547_980063_b27_f4_001_th.jpg", page:"https://www.getty.edu/publications/scores/object-index/630/", from:"Getty Scores Project", lic:"shown for study"}},
  {who:"Brian Eno", title:"Music for Airports", themes:["page","machine"], year:1978, yearText:"1978",
   note:"Eno drew the shape of each track on the back of the record: loops of different lengths drifting in and out of step. It reads more like a plan for a system than a list of notes, which is what the music is.",
   credit:"Brian Eno. EG Records.",
   go:"Read Henry Brewer's post on graphic scores and improvisation", link:"https://henrybrewer.myblog.arts.ac.uk/2022/04/29/hgkjs/", where:"Henry Brewer's blog",
   img:{src:"https://henrybrewer.myblog.arts.ac.uk/files/2022/04/Screenshot-2022-04-30-at-09.40.47.png", page:"https://henrybrewer.myblog.arts.ac.uk/2022/04/29/hgkjs/", from:"Henry Brewer's blog", lic:"shown for study"}},
  {who:"Iannis Xenakis", title:"Mycènes Alpha", themes:["machine"], year:1978, yearText:"1978",
   note:"The first piece made entirely on the UPIC, a drawing board Xenakis built that turns lines drawn with a pen straight into electronic sound.",
   credit:"Iannis Xenakis. Editions Salabert. Photo of the UPIC drawing table by 1904.CC.",
   go:"Read about it at the Visual Music Archive", link:"https://visualmusicarchive.org/works/code/w/mycenae-alpha.html", where:"Visual Music Archive",
   img:{src:T+"0/08/Xenakis_UPIC_system_drawing_table_detail.jpg/500px-Xenakis_UPIC_system_drawing_table_detail.jpg", page:C+"Xenakis_UPIC_system_drawing_table_detail.jpg", lic:"photo CC0", cap:"The UPIC drawing table."}},

  // 1980s and 1990s
  {who:"Ellen Fullman", title:"Long String Instrument", themes:["place","machine"], year:1981, yearText:"1981 onwards",
   note:"Dozens of wires stretched across a room, played by walking along them with rosined fingers. Fullman's notation tells players where to stand and how far to walk, so the timing comes from distance.",
   credit:"Ellen Fullman.",
   go:"Read Fullman describe the instrument at Rhizome", link:"https://old.rhizome.org/editorial/2009/nov/06/solo-performance-of-ellen-fullman-presented-by-kra/", where:"Rhizome"},
  {who:"Annea Lockwood", title:"A Sound Map of the Hudson River", themes:["place"], year:1982, yearText:"1982",
   note:"Lockwood recorded the Hudson from its source in the Adirondacks to the Atlantic, and set the recordings beside a map with numbered sites and times, so you can follow where you are as you listen.",
   credit:"Annea Lockwood. Lovely Music.",
   go:"Visit Annea Lockwood's website", link:"https://www.annealockwood.com/compositions/", where:"Annea Lockwood",
   img:{src:"https://www.annealockwood.com/wp-content/uploads/2017/07/soundmaphudson_cover.jpg", page:"https://www.annealockwood.com/compositions/", from:"Annea Lockwood", lic:"shown for study"}},
  {who:"Anthony Braxton", title:"Composition No. 192", themes:["together","page"], year:1996, yearText:"1996",
   note:"Braxton names his works by number and often by a drawn title too. This one is from his Ghost Trance Music, a long pulse that players can leave and rejoin, carrying fragments of other pieces with them.",
   credit:"Anthony Braxton Papers, Music Division, Library of Congress.",
   go:"Read the Library of Congress on Braxton's musical language", link:"https://blogs.loc.gov/music/2025/12/the-musical-language-of-anthony-braxton/", where:"Library of Congress",
   img:{src:"https://blogs.loc.gov/music/files/2025/12/1Braxton_blogLanding.jpg", page:"https://blogs.loc.gov/music/2025/12/the-musical-language-of-anthony-braxton/", from:"Library of Congress", lic:"shown for study"}},
  {who:"Michael Pisaro", title:"/clouds/", themes:["words","page"], year:1996, yearText:"1996",
   note:"Single quiet notes scattered across a clock that ticks every 15 seconds, each player sounding now and then, like small clouds drifting past. Pisaro and the Wandelweiser composers made spare scores like this about one sound, a long duration or a place.",
   credit:"Michael Pisaro-Liu. Edition Wandelweiser.",
   go:"Visit Michael Pisaro-Liu's website", link:"https://www.michaelpisaro-liu.com/", where:"Michael Pisaro-Liu",
   img:{src:"images/scores/michael-pisaro-clouds-1996-sm.png", big:"images/scores/michael-pisaro-clouds-1996.png", page:"https://www.michaelpisaro-liu.com/introduction", lic:"shared with permission of Michael Pisaro-Liu", from:"Michael Pisaro-Liu"}},
  {who:"Christian Marclay", title:"Graffiti Composition", themes:["place","page"], year:1996, yearText:"1996 to 2002",
   note:"In 1996 Marclay pasted sheets of blank music paper on walls around Berlin and left them to the city. Passers by drew, wrote and stuck things on them, and he photographed what they left. The photographs, 150 in all, are played as a score, with musicians reading whatever marks they find.",
   credit:"© Christian Marclay. Courtesy Paula Cooper Gallery, New York.",
   go:"Visit Christian Marclay's page at Paula Cooper Gallery", link:"https://www.paulacoopergallery.com/artists/christian-marclay", where:"Paula Cooper Gallery",
   img:{src:"images/scores/christian-marclay-graffiti-composition-sm.jpg", big:"images/scores/christian-marclay-graffiti-composition.jpg", page:"https://www.paulacoopergallery.com/artists/christian-marclay", lic:"reproduced with permission", from:"Paula Cooper Gallery", cap:"Christian Marclay, Graffiti Composition, 1996-2002. Individual sheet. Portfolio of 150 digital prints, color, case. Published by Paula Cooper Gallery, New York."}},

  // 2000s onwards
  {who:"Matana Roberts", title:"Coin Coin", themes:["together","words"], year:2011, yearText:"2011 onwards",
   note:"A planned twelve chapter cycle about African American history and Roberts's own family. The scores are collages of photographs, documents and marks that the players read and improvise from, which Roberts calls panoramic sound quilting.",
   credit:"Matana Roberts. Courtesy of Constellation Records.",
   go:"Read Cam Scott's interview with Roberts in MVT", link:"https://mvt-journal.squarespace.com/matana-roberts", where:"MVT",
   img:{src:"https://images.squarespace-cdn.com/content/v1/5641ae22e4b0de34bd9183d0/1518401143898-CBBI4DMHWWRN7W628EW1/MR_CC3_collage02.jpg?format=1000w", big:"https://images.squarespace-cdn.com/content/v1/5641ae22e4b0de34bd9183d0/1518401143898-CBBI4DMHWWRN7W628EW1/MR_CC3_collage02.jpg?format=2500w", page:"https://mvt-journal.squarespace.com/matana-roberts", from:"MVT", lic:"shown for study", cap:"A Coin Coin collage."}},
  {who:"Tom Richards, after Daphne Oram", title:"Mini Oramics", themes:["machine"], year:2016, yearText:"1973 / 2016",
   note:"Oram planned a desktop Oramics in the early 1970s but never had the money to build it. In 2016 Tom Richards built one from her notes and drawings, using only technology that existed in 1973, then gave composers a few days each to draw new music for it.",
   credit:"Tom Richards. Daphne Oram Trust.",
   go:"Read about Mini Oramics at the Daphne Oram Trust", link:"https://daphneoram.org/?p=4479", where:"Daphne Oram Trust",
   img:{src:T+"7/75/Oramics_-_Two_waveform_slides_painted_by_Daphne_Oram%2C_1965-80.jpg/500px-Oramics_-_Two_waveform_slides_painted_by_Daphne_Oram%2C_1965-80.jpg", big:T+"7/75/Oramics_-_Two_waveform_slides_painted_by_Daphne_Oram%2C_1965-80.jpg/960px-Oramics_-_Two_waveform_slides_painted_by_Daphne_Oram%2C_1965-80.jpg", page:C+"Oramics_-_Two_waveform_slides_painted_by_Daphne_Oram,_1965-80.jpg", lic:"CC BY 2.0, tpholland", cap:"Two waveform slides painted by Daphne Oram, 1965–80, at the Science Museum."}},
  {who:"Eli Keszler", title:"Planning Permissions", themes:["page","place"], year:2017, yearText:"2017",
   note:"Keszler is a drummer who also builds installations of long wires struck by small motors across a room. His scores look like architects' drawings. From Tonebook, a book of graphic scores by experimental musicians.",
   credit:"Eli Keszler. From Tonebook, edited by Michael Anzuoni and Lea Bertucci, Inpatient Press, 2017.",
   go:"See The Wire's gallery from Tonebook", link:"https://www.thewire.co.uk/galleries/gallery-the-tonebook-collection-of-graphic-scores", where:"The Wire",
   img:{src:"https://www.thewire.co.uk/2017/09/20/Screen_Shot_2017-09-19_at_103055_AM.png", page:"https://www.thewire.co.uk/galleries/gallery-the-tonebook-collection-of-graphic-scores", from:"The Wire", lic:"shown for study"}},
  {who:"Leila Bordreuil", title:"Afterwars", themes:["page"], year:2017, yearText:"2017",
   note:"An excerpt from a score by the cellist Leila Bordreuil, who works with amplified cello and very physical, noisy playing. From Tonebook.",
   credit:"Leila Bordreuil. From Tonebook, Inpatient Press, 2017.",
   go:"See The Wire's gallery from Tonebook", link:"https://www.thewire.co.uk/galleries/gallery-the-tonebook-collection-of-graphic-scores", where:"The Wire",
   img:{src:"https://www.thewire.co.uk/2017/09/20/Screen_Shot_2017-09-19_at_103245_AM.png", page:"https://www.thewire.co.uk/galleries/gallery-the-tonebook-collection-of-graphic-scores", from:"The Wire", lic:"shown for study"}},
  {who:"Alan Courtis", title:"The Ansugo Studies", themes:["page"], year:2017, yearText:"2017",
   note:"An excerpt from a score by the Argentine musician Alan Courtis, a founder of the group Reynols. From Tonebook.",
   credit:"Alan Courtis. From Tonebook, Inpatient Press, 2017.",
   go:"See The Wire's gallery from Tonebook", link:"https://www.thewire.co.uk/galleries/gallery-the-tonebook-collection-of-graphic-scores", where:"The Wire",
   img:{src:"https://www.thewire.co.uk/2017/09/20/Screen_Shot_2017-09-19_at_103439_AM.png", page:"https://www.thewire.co.uk/galleries/gallery-the-tonebook-collection-of-graphic-scores", from:"The Wire", lic:"shown for study"}},
  {who:"Aki Onda", title:"Cassette Memories", themes:["place","machine"], year:2017, yearText:"2017",
   note:"For decades Onda has carried a Walkman and recorded everyday life on cassette, then played the tapes back live as a kind of sound diary. This is his score for that practice. From Tonebook.",
   credit:"Aki Onda. From Tonebook, Inpatient Press, 2017.",
   go:"See The Wire's gallery from Tonebook", link:"https://www.thewire.co.uk/galleries/gallery-the-tonebook-collection-of-graphic-scores", where:"The Wire",
   img:{src:"https://www.thewire.co.uk/2017/09/20/Screen_Shot_2017-09-19_at_103511_AM.png", page:"https://www.thewire.co.uk/galleries/gallery-the-tonebook-collection-of-graphic-scores", from:"The Wire", lic:"shown for study"}},
  {who:"Zeena Parkins", title:"Lace: Movement II", themes:["page"], year:2017, yearText:"2017",
   note:"Parkins, a harpist and improviser, has made scores from lace, reading its holes and threads as music. An excerpt, from Tonebook.",
   credit:"Zeena Parkins. From Tonebook, Inpatient Press, 2017.",
   go:"See The Wire's gallery from Tonebook", link:"https://www.thewire.co.uk/galleries/gallery-the-tonebook-collection-of-graphic-scores", where:"The Wire"},
  {who:"Raven Chacon", title:"American Ledger (No. 1)", themes:["page","place"], year:2018, yearText:"2018",
   note:"Chacon is a Diné composer and artist whose scores often carry land, history and language in them. In 2022 he became the first Native American composer to win the Pulitzer Prize for Music. American Ledger (No. 1) is a score printed on a vinyl banner.",
   credit:"Artwork © Raven Chacon, courtesy of Sikkema Malloy Jenkins, New York.",
   go:"See Raven Chacon at Sikkema Malloy Jenkins", link:"https://www.smjny.com/raven-chacon", where:"Sikkema Malloy Jenkins",
   img:{src:"images/scores/raven-chacon-american-ledger-no-1-sm.jpg", big:"images/scores/raven-chacon-american-ledger-no-1.jpg", page:"https://www.smjny.com/raven-chacon", lic:"Artwork © Raven Chacon, courtesy of Sikkema Malloy Jenkins, New York, shown with permission", from:"Sikkema Malloy Jenkins"}},
  {who:"Muyassar Kurdi", title:"Migration", themes:["page"], year:2023, yearText:"2023",
   note:"A score with no fixed start or end. The player decides the pitch, tempo, which way to read it and what to play it on, and Kurdi offers ways in without closing any down.",
   credit:"Score © Muyassar Kurdi. Reproduced in Harper's Magazine, February 2026.",
   go:"Read Olivia Giovetti's essay in Harper's", link:"https://harpers.org/archive/2026/02/sight-and-sound-olivia-giovetti-graphic-scores/", where:"Harper's Magazine",
   img:{src:"https://wp.harpers.org/wp-content/uploads/2026/01/CUT-22-scaled.jpg", page:"https://harpers.org/archive/2026/02/sight-and-sound-olivia-giovetti-graphic-scores/", from:"Harper's Magazine", lic:"© Muyassar Kurdi, shown for study"}},
  {who:"Oskar Fischinger", title:"Ornament Sound", themes:["machine"], year:1931, yearText:"c. 1931",
   note:"Fischinger drew rows of zigzags, waves and teeth on cards, then photographed them onto the soundtrack strip of a film. Played through a projector the patterns became tones, which he took as proof that ornaments are music. In Moscow, Arseny Avraamov's team had been drawing sound the same way since 1930.",
   credit:"Oskar Fischinger. © Center for Visual Music, Los Angeles.",
   go:"Read Fischinger's own text at the Center for Visual Music", link:"https://centerforvisualmusic.org/Fischinger/SoundOrnaments.htm", where:"Center for Visual Music"},
  {who:"Krzysztof Penderecki", title:"Polymorphia", themes:["page"], year:1961, yearText:"1961",
   note:"For 48 strings. Penderecki drew the sound before he wrote it: thick bands for clusters and wavering lines that he took from the readings of brain scans. He drew the bands in with blue and black felt pens, so the sketch looks like the noise it makes.",
   credit:"Krzysztof Penderecki. Moldenhauer Archives, Music Division, Library of Congress.",
   go:"See it on the Library of Congress music blog", link:"https://blogs.loc.gov/music/2020/04/in-memoriam-krzysztof-penderecki-1933-2020/", where:"Library of Congress"},
  {who:"La Monte Young and Jackson Mac Low (eds)", title:"An Anthology of Chance Operations", themes:["words"], year:1963, yearText:"1963",
   note:"A book of scores, poems, essays and plans by Young's circle, gathered in 1960 and 1961 and designed by George Maciunas. Brecht, Ono, Mac Low, Young and others are all in it, and it helped set the shape of Fluxus.",
   credit:"La Monte Young, Jackson Mac Low and George Maciunas. Getty Research Institute.",
   go:"See it in the Getty Scores Project", link:"https://www.getty.edu/publications/scores/object-index/238/", where:"Getty",
   img:{src:"https://www.getty.edu/publications/scores/_assets/images/figures/thumbnails/r611559_94_b19099_001_th.jpg", page:"https://www.getty.edu/publications/scores/object-index/238/", from:"Getty Scores Project", lic:"shown for study"}},
  {who:"Yvonne Rainer", title:"The Mind Is a Muscle", themes:["together","page"], year:1966, yearText:"1966–68",
   note:"Rainer's notebooks for this dance are full of drawn scores: lines, boxes and arrows for who moves where and when. Trio A, its best known part, has been written down in dance notation too, but is mostly passed on in person by dancers Rainer has taught.",
   credit:"Yvonne Rainer. Getty Research Institute, Yvonne Rainer Papers.",
   go:"See the scores in the Getty Scores Project", link:"https://www.getty.edu/publications/scores/object-index/453/", where:"Getty",
   img:{src:"https://www.getty.edu/publications/scores/_assets/images/figures/thumbnails/gri_2006_m_24_43_r_330391ds_th.jpg", page:"https://www.getty.edu/publications/scores/object-index/453/", from:"Getty Scores Project", lic:"shown for study"}},
  {who:"Maryanne Amacher", title:"City Links", themes:["place","machine"], year:1967, yearText:"1967 onwards",
   note:"Amacher put microphones in different parts of a city and sent the live sound down phone lines to somewhere else, so you could listen to a far off harbour or street for hours. The first, in Buffalo in 1967, ran for 28 hours on the radio. Her plans and notes are collected in the book pictured.",
   credit:"Maryanne Amacher. Selected Writings and Interviews, edited by Amy Cimini and Bill Dietz, Blank Forms, 2020.",
   go:"Read the Brooklyn Rail on her collected writings", link:"https://brooklynrail.org/2021/04/art_books/Maryanne-Amachers-Selected-Writings-and-Interviews/", where:"The Brooklyn Rail",
   img:{src:"https://studio.brooklynrail.org/assets/957218bd-df05-4212-910c-81563f65a153.jpg", page:"https://brooklynrail.org/2021/04/art_books/Maryanne-Amachers-Selected-Writings-and-Interviews/", from:"The Brooklyn Rail", lic:"shown for study", cap:"Cover of Amacher's Selected Writings and Interviews."}},
  {who:"Cornelius Cardew and the Scratch Orchestra", title:"The Great Learning", themes:["words","together"], year:1968, yearText:"1968–71",
   note:"Seven paragraphs from Confucius, in Ezra Pound's translation, each set as a different kind of score, some for trained players and many for anyone at all. Paragraph 7 asks a crowd of untrained voices to sing long notes and copy a neighbour. Working it out at Morley College led to the Scratch Orchestra.",
   credit:"Cornelius Cardew. Pictured: Optophono's edition of Paragraph 7.",
   go:"Read a listener's account of the full nine hour piece", link:"https://www.cookylamoo.com/boringlikeadrill/2015/07/the-great-learning-at-union-chapel-2015.html", where:"Boring Like a Drill",
   img:{src:"https://f4.bcbits.com/img/0014940587_16.jpg", big:"https://f4.bcbits.com/img/0014940587_10.jpg", page:"https://optophono.bandcamp.com/merch/great-learning-limited-edition-box", from:"Optophono", lic:"shown for study", cap:"Optophono's box edition of Paragraph 7."}},
  {who:"George Crumb", title:"Spiral Galaxy", themes:["page"], year:1972, yearText:"1972",
   note:"The last piece of Makrokosmos I, for amplified piano, written out as a spiral the pianist reads round and round. Crumb drew every score by hand and said the music should look the way it sounds.",
   credit:"George Crumb, from Makrokosmos, Volume I. C.F. Peters.",
   go:"Read Guarneri Hall's notes on Crumb's scores", link:"https://guarnerihall.org/george-crumb-ancient-mysteries-and-the-universe-of-dreams-program-notes/", where:"Guarneri Hall"},
  {who:"Hanne Darboven", title:"Wende >80<", themes:["page","words"], year:1980, yearText:"1980–81",
   note:"Darboven filled thousands of pages with handwritten numbers worked out from calendar dates. Here she gave each number a note, so 416 sheets of drawing are also a score, released on eleven records.",
   credit:"Hanne Darboven. The Museum of Modern Art, New York.",
   go:"See it at MoMA", link:"https://www.moma.org/collection/works/71833", where:"MoMA"},
  {who:"John Zorn", title:"Cobra", themes:["together"], year:1984, yearText:"1984",
   note:"A game for improvisers and a prompter, who holds up cards that call for changes, duos, swaps and memories. Players can ask for cards with hand signs, so the music turns on who wants what. It was never published and is passed on in person.",
   credit:"John Zorn.",
   go:"Read Heavy Blog Is Heavy on Cobra and Zorn's game pieces", link:"https://www.heavyblogisheavy.com/2016/11/10/musical-chess-cobra-and-john-zorns-game-pieces/", where:"Heavy Blog Is Heavy",
   img:{src:"https://storage.ghost.io/c/8b/c6/8bc603be-b831-44f6-8ffb-773be5bd45c8/content/images/wp-content/uploads/2016/11/cobra-score480px.preview.jpg", page:"https://www.heavyblogisheavy.com/2016/11/10/musical-chess-cobra-and-john-zorns-game-pieces/", from:"Heavy Blog Is Heavy", lic:"shown for study"}},
  {who:"Butch Morris", title:"Conduction", themes:["together"], year:1985, yearText:"1985 onwards",
   note:"Morris built a vocabulary of hand signs and baton moves, repeat, sustain, louder, pass it on, and used it to shape music live with any group in front of him. The score is in his hands. He led more than 140 Conductions with thousands of musicians.",
   credit:"Lawrence D. Butch Morris. Photo: Luciano Rossetti, via Craftsmanship Magazine.",
   go:"Read Francis Davis on Morris in Craftsmanship Magazine", link:"https://craftsmanship.net/the-conductionist/", where:"Craftsmanship Magazine",
   img:{src:"https://craftsmanship.net/wp-content/uploads/2015/07/The-Conductionist-Img3-1536x1224.jpg", page:"https://craftsmanship.net/the-conductionist/", from:"Craftsmanship Magazine", lic:"shown for study", cap:"Butch Morris conducting."}},
  {who:"Hildegard Westerkamp", title:"Harbour Symphony", themes:["place","together"], year:1986, yearText:"1986",
   note:"Music for more than a hundred boat horns. On 2 May 1986 nearly 150 boats gathered in Vancouver Harbour and someone on board each one sounded its horn from Westerkamp's score, for seven minutes, to open the Canada Pavilion at Expo 86.",
   credit:"Hildegard Westerkamp. Commissioned by the Canada Pavilion, Expo 86.",
   go:"Read about it on Hildegard Westerkamp's website", link:"https://www.hildegardwesterkamp.ca/sound/comp/3/harboursymphonies/", where:"Hildegard Westerkamp",
   img:{src:"https://www.hildegardwesterkamp.ca/sound/comp/3/harboursymphonies/files/small-301.gif", page:"https://www.hildegardwesterkamp.ca/sound/comp/3/harboursymphonies/", from:"Hildegard Westerkamp", lic:"shown for study", cap:"Part of the score for boat horns."}},
  {who:"Christina Kubisch", title:"Electrical Walks", themes:["place","machine"], year:2003, yearText:"2003 onwards",
   note:"Kubisch built headphones that turn the electromagnetic fields around us into sound, then made maps of cities marking the strongest spots: cash machines, security gates, shop signs, trams. You walk the map and listen. She has called the map her score.",
   credit:"Christina Kubisch.",
   go:"Read Caitlin Woolsey's interview at the Nasher Sculpture Center", link:"https://www.nashersculpturecenter.org/read-watch/articles/article/id/286", where:"Nasher Sculpture Center",
   img:{src:"https://www.nashersculpturecenter.org/Portals/0/Documents/christina-kubisch-electrical-walks-map-1110x1110.jpg", page:"https://www.nashersculpturecenter.org/read-watch/articles/article/id/286", from:"Nasher Sculpture Center", lic:"shown for study", cap:"An Electrical Walks map."}},
  {who:"Chiyoko Szlavnics", title:"Gradients of Detail", themes:["page"], year:2006, yearText:"2006",
   note:"Szlavnics starts with drawings of lines, then turns their slopes and crossings into long, slowly gliding tones in just intonation, so you hear the angles of the drawing as beating and shimmer.",
   credit:"© Chiyoko Szlavnics.",
   go:"Read Lucie Nezri on Szlavnics's drawings and music", link:"https://disceque.substack.com/p/lines-and-clouds-1", where:"dis ce que",
   img:{src:"https://substackcdn.com/image/fetch/$s_!MpN1!,w_1456,c_limit,f_auto,q_auto:good,fl_progressive:steep/https%3A%2F%2Fsubstack-post-media.s3.amazonaws.com%2Fpublic%2Fimages%2Fc27feb89-6ad0-4344-8bcb-23b86ea8dd69_1571x869.png", page:"https://disceque.substack.com/p/lines-and-clouds-1", from:"dis ce que", lic:"shown for study", cap:"The first page of the score."}},
  {who:"Éliane Radigue", title:"Occam Ocean", themes:["together","beyond"], year:2011, yearText:"2011 onwards",
   note:"There is no written score. Radigue made each piece with its performers, by talking and listening together over many meetings, and the music passes on by ear. The series grew to 22 solos and more than 20 pieces for groups.",
   credit:"Éliane Radigue. Pictured: Occam Ocean 1, with Rhodri Davies, Julia Eckhardt and Carol Robinson, Shiiin.",
   go:"Read a review of Occam Ocean Vol. 1 at The Hum", link:"https://blogthehum.com/2017/11/27/on-eliane-radigues-occam-ocean-vol-1-out-via-shiin/", where:"The Hum",
   img:{src:"https://f4.bcbits.com/img/0021991074_16.jpg", big:"https://f4.bcbits.com/img/0021991074_10.jpg", page:"https://rhodridavies.bandcamp.com/merch/eliane-radigue-occam-ocean-1-double-cd", from:"Rhodri Davies, Bandcamp", lic:"shown for study", cap:"Cover of Occam Ocean 1."}},
  {who:"Jennifer Walshe", title:"Historical Documents of the Irish Avant-Garde", themes:["words","beyond"], year:2015, yearText:"2015",
   note:"Walshe and friends invented a whole history of Irish experimental music, from the 1830s to the 1980s, with made up composers, scores, recordings and essays, all kept by a made up archive. The score shown belongs to one of those invented composers. A serious game about who gets written into history.",
   credit:"Jennifer Walshe and collaborators. Aisteach Foundation.",
   go:"Explore the Aisteach archive", link:"https://aisteach.org/", where:"Aisteach",
   img:{src:"https://aisteach.org/assets/img/andrewhuntscorefigure2-724x1024.jpeg", page:"https://aisteach.org/", from:"Aisteach", lic:"shown for study", cap:"A score from the entry on Andrew Hunt, one of Aisteach's invented composers."}},
  {who:"Dyski and Tom Whitwell", title:"Sound Maps", themes:["place"], year:2024, yearText:"2024 onwards",
   note:"Scores drawn by a plotter from maps of the place where the music is made, used on Dyski's Sound Maps residencies and on this site.",
   credit:"Dyski and Tom Whitwell. Marys Helol, Port Navas, 16 April 2024.",
   go:"About the Sound Maps residency", link:(window.DYSKI_URL||"https://dyski.co")+"/Sound-Maps-Residency", where:"Dyski", open:true,
   img:{src:"images/scores/sound-maps-port-navas-2024.png", big:"images/scores/sound-maps-port-navas-2024.png", page:(window.DYSKI_URL||"https://dyski.co")+"/Sound-Maps-Residency", lic:"shared by Dyski", from:"Dyski"}}
];

window.COLLECTIONS = [
 {
  "name": "The Scores Project, Getty Research Institute",
  "note": "A free online book on notation in music, art, poetry and dance from 1950 to 1975, with more than two thousand images and recordings.",
  "link": "https://www.getty.edu/publications/scores/"
 },
 {
  "name": "John Cage Notations Project Collection, Northwestern University",
  "note": "The manuscripts Cage gathered for Notations, 463 works from Boulez to the Beatles, with the letters that came with them. Digitised and searchable.",
  "link": "https://dc.library.northwestern.edu/collections/76d480c3-8536-42c8-87e7-eba697ac0b30"
 },
 {
  "name": "The Fluxus Performance Workbook",
  "note": "Hundreds of Fluxus event scores in one free PDF, edited by Ken Friedman, Owen Smith and Lauren Sawchyn for Performance Research in 2002.",
  "link": "https://www.fondazionebonotto.org/admin/download/file/8237733_fluxusworkbook.pdf"
 },
 {
  "name": "Fondazione Bonotto, Fluxus collection",
  "note": "A huge online collection of Fluxus and experimental poetry: scores, boxes, records, posters and documents.",
  "link": "https://www.fondazionebonotto.org/en/collection/fluxus"
 },
 {
  "name": "Frog Peak Music, Unbound",
  "note": "An artist run composers' collective that puts scores online for free, including Christian Wolff's Prose Collection and James Tenney's manuscripts.",
  "link": "https://www.frogpeak.org/unbound"
 },
 {
  "name": "Experimental Music Catalogue",
  "note": "Started by Christopher Hobbs in 1969 to circulate scores by Cardew, the Scratch Orchestra and their circle. Still running.",
  "link": "http://www.experimentalmusic.co.uk/emc/index.html"
 },
 {
  "name": "Edition Wandelweiser",
  "note": "The composers' collective and publisher behind much of today's quiet, open scoring, with a catalogue of scores to order.",
  "link": "https://www.wandelweiser.de/"
 },
 {
  "name": "Contact: A Journal for Contemporary Music",
  "note": "The British new music journal of 1971 to 1990, digitised by Goldsmiths and free to read, including its early reviews of the Experimental Music Catalogue.",
  "link": "https://contactjournal.gold.ac.uk/"
 },
 {
  "name": "Sound American, The Mapping Issue",
  "note": "An issue of the New York music journal given over to mapping, free to read online, closing with a conversation with Annea Lockwood.",
  "link": "https://soundamerican.org/issues/mapping"
 },
 {
  "name": "British Music Collection, Sound and Music",
  "note": "Thousands of scores by composers in the UK, searchable by graphic score.",
  "link": "https://britishmusiccollection.org.uk/tags/graphic-score"
 },
 {
  "name": "Daphne Oram Collection, Goldsmiths",
  "note": "Oram's tapes, scores, papers and code, held at Goldsmiths, University of London, searchable online and open to visit by appointment.",
  "link": "https://www.daphneoram.org/?p=4561"
 }
];

const WC = q => "https://search.worldcat.org/search?q=" + encodeURIComponent(q);
const CV = k => "https://covers.openlibrary.org/b/" + k + "-M.jpg";
window.READING = [
 {
  "part": "making",
  "group": "Scores to play from",
  "q": "Which of these could you play tomorrow, with what you already have?",
  "items": [
   {
    "t": "Notations",
    "img": "https://covers.openlibrary.org/b/isbn/9780871100009-M.jpg",
    "a": "John Cage and Alison Knowles (eds)",
    "p": "Something Else Press, 1969",
    "n": "Pages from 269 composers, each with a few words from them. Open it anywhere. Notice who is in it, and who isn't.",
    "link": "https://archive.org/details/bwb_S0-BNC-491",
    "borrow": true,
    "perm": {"t": "Permission granted courtesy of the John Cage Trust", "link": "https://johncage.org/"}
   },
   {
    "t": "Notations 21",
    "img": "https://archive.org/services/img/notations-21",
     "a": "Theresa Sauer (ed.)",
    "p": "Mark Batty, 2009",
    "n": "The same idea forty years on, with a much wider spread of people and places.",
    "link": "https://search.worldcat.org/oclc/335646420"
   },
   {
    "t": "Graphème",
    "img": "https://i0.wp.com/smallestfunctionalunit.com/wp-content/uploads/2026/02/the-5-volumes-graphic-1-scaled.jpg?fit=2560%2C640&ssl=1",
    "k": "Score series",
    "a": "smallest functional unit",
    "p": "2020",
    "n": "Books of graphic and hybrid scores by composers from around the world, set up by the improvisers Ute Wassermann, Tony Buck, Mazen Kerbaj, Magda Mayas and Racha Gharbieh. Five volumes so far. Scores made to be played, by people who play.",
    "link": "https://smallestfunctionalunit.com/"
   },
   {
    "t": "FUKT 23: Sound",
    "img": "https://tenderbooks.co.uk/cdn/shop/files/Tenderbooks-14_7e921ad4-74ab-42d4-aee5-6c76048ee0a5_grande.jpg?v=1762183644",
    "a": "Thirty one artists",
    "p": "FUKT magazine, 2025",
    "n": "An issue of the drawing magazine given over to sound: graphic scores, vibration, listening, and drawings that become sound and back again. Daphne Oram, Christina Kubisch, Raven Chacon, Christine Sun Kim, Channa Horwitz, Iannis Xenakis and many more.",
    "link": "https://tenderbooks.co.uk/products/fukt-23-sound"
   },
   {
    "t": "The Scores Project",
    "img": "https://www.getty.edu/publications/scores/_assets/images/promo-image-5.jpg",
    "a": "Getty Research Institute",
    "p": "Getty Publications, free online",
    "n": "Essays, high quality images and recordings, including Wadada Leo Smith alongside the New York School. All free to read online.",
    "link": "https://www.getty.edu/publications/scores/",
    "free": true
   },
   {
    "t": "Word Events: Perspectives on Verbal Notation",
    "img": "https://images-eu.bookshop.org/images/9781441173102.jpg?v=enc-v1&height=500",
    "a": "John Lely and James Saunders",
    "p": "Continuum, 2012",
    "n": "Scores made only of words, from Fluxus cards to recent pieces, each printed in full with a short essay on how it works. Pick one and do it today.",
    "link": "https://search.worldcat.org/oclc/751752777"
   },
   {
    "t": "Tonebook",
    "img": "https://after8books.com/cdn/shop/files/the-tonebook.jpg?v=1790811761&width=600",
    "a": "Michael Anzuoni and Lea Bertucci (eds)",
    "p": "Inpatient Press, 2017",
    "n": "Graphic scores by experimental musicians working now, in full colour with notes from each composer. Both an exhibition and a manual.",
    "link": "https://search.worldcat.org/search?q=Tonebook+Inpatient+Press"
   }
  ]
 },
 {
  "part": "making",
  "group": "Playing together",
  "q": "How will the two of you make decisions, and what happens when you disagree?",
  "items": [
   {
    "t": "Deep Listening: A Composer's Sound Practice",
    "img": "https://covers.openlibrary.org/b/id/388057-M.jpg",
    "a": "Pauline Oliveros",
    "p": "iUniverse, 2005",
    "n": "Exercises for listening alone and together. A good thing to do with your partner before you start.",
    "link": "https://search.worldcat.org/search?q=Deep%20Listening%20Pauline%20Oliveros"
   },
   {
    "t": "Improvisation: Its Nature and Practice in Music",
    "img": "https://covers.openlibrary.org/b/isbn/9780306805288-M.jpg",
    "a": "Derek Bailey",
    "p": "1980, revised 1992",
    "n": "Musicians from many traditions on how they make things up, in plain words.",
    "link": "https://search.worldcat.org/search?q=Improvisation%20Derek%20Bailey"
   },
   {
    "t": "Treatise Handbook",
    "img": "https://www.sheetmusicplus.com/smp-cdn-assets/items/1012013/cover_images/cover-large_file.png@900",
    "a": "Cornelius Cardew",
    "p": "Edition Peters, 1971",
    "n": "Cardew on how Treatise came about, plus his essay Towards an Ethic of Improvisation. Read it alongside his later Stockhausen Serves Imperialism (1974), where he turned on much of this music.",
    "link": "https://search.worldcat.org/search?q=Treatise%20Handbook%20Cornelius%20Cardew"
   },
   {
    "t": "Into the Maelstrom: Music, Improvisation and the Dream of Freedom",
    "img": "https://images-us.bookshop.org/ingram/9781628927696.jpg?width=400",
    "a": "David Toop",
    "p": "Bloomsbury, 2016",
    "n": "A long, generous history of free improvisation and the hopes people pinned on it.",
    "link": "https://search.worldcat.org/oclc/949755974"
   }
  ]
 },
 {
  "part": "making",
  "group": "Listening, walking and maps",
  "q": "What would you notice if you listened to a place before you drew it?",
  "items": [
   {
    "t": "Soundwalking",
    "k": "Essay",
    "a": "Hildegard Westerkamp",
    "p": "Sound Heritage, 1974",
    "n": "A short essay on walking and listening that turned into a world wide practice. Free to read, in her revised version from 2001.",
    "link": "https://econtact.ca/4_3/Soundwalking.html",
    "free": true
   },
   {
    "t": "Everything Sings: Maps for a Narrative Atlas",
    "img": "https://covers.openlibrary.org/b/id/13557646-M.jpg",
    "a": "Denis Wood",
    "p": "Siglio, 2010",
    "n": "Maps of one neighbourhood drawn from things like jack o' lanterns and the light from streetlamps. A lesson in what a map can be.",
    "link": "https://search.worldcat.org/search?q=Everything%20Sings%20Denis%20Wood"
   },
   {
    "t": "Lines: A Brief History",
    "img": "https://covers.openlibrary.org/b/isbn/9780415424264-M.jpg",
    "a": "Tim Ingold",
    "p": "Routledge, 2007",
    "n": "An anthropologist on walking, writing, maps and notation as kinds of line.",
    "link": "https://search.worldcat.org/search?q=Lines%20Tim%20Ingold"
   },
   {
    "t": "The Tuning of the World (The Soundscape)",
    "img": "https://covers.openlibrary.org/b/id/8453512-M.jpg",
    "a": "R. Murray Schafer",
    "p": "Knopf, 1977",
    "n": "Where the idea of the soundscape came from. Read it critically: its ideas of pure and polluted sound have been questioned a great deal since.",
    "link": "https://archive.org/details/tuningofworld0000scha",
    "borrow": true
   },
   {
    "t": "Listening to Noise and Silence",
    "img": "https://covers.openlibrary.org/b/id/7246124-M.jpg",
    "a": "Salomé Voegelin",
    "p": "Continuum, 2010",
    "n": "A philosophy of sound art that starts from the act of listening rather than the object.",
    "link": "https://search.worldcat.org/search?q=Listening%20to%20Noise%20and%20Silence%20Salom%C3%A9%20Voegelin"
   },
   {
    "t": "Silence: Lectures and Writings",
    "img": "https://covers.openlibrary.org/b/id/452775-M.jpg",
    "a": "John Cage",
    "p": "Wesleyan University Press, 1961",
    "n": "Cage's lectures, some laid out on the page like scores, with short stories scattered through. Read one aloud slowly and listen to the room while you do.",
    "link": "https://search.worldcat.org/oclc/1175426"
   }
  ]
 },
 {
  "part": "thinking",
  "group": "What a score asks of you",
  "q": "What does your score leave for your partner to decide?",
  "items": [
   {
    "t": "Experimental Music: Cage and Beyond",
    "img": "https://covers.openlibrary.org/b/isbn/9780521653831-M.jpg",
    "a": "Michael Nyman",
    "p": "1974, second edition Cambridge University Press 1999",
    "n": "The book that named the scene, written from inside it. Useful, full of score examples, and worth reading against Lewis and Piekut.",
    "link": "https://search.worldcat.org/search?q=Experimental%20Music%20Michael%20Nyman"
   },
   {
    "t": "Experimental Music Since 1970",
    "img": "https://images-us.bookshop.org/ingram/9781628922479.jpg?width=400",
    "a": "Jennie Gottschalk",
    "p": "Bloomsbury, 2016",
    "n": "Where things went next, with lots on text scores, field recording and place.",
    "link": "https://search.worldcat.org/oclc/919858326"
   },
   {
    "t": "Words to Be Looked At: Language in 1960s Art",
    "img": "https://covers.openlibrary.org/b/id/2341782-M.jpg",
    "a": "Liz Kotz",
    "p": "MIT Press, 2007",
    "n": "How the event score moved between music and art, from Cage to Fluxus and Yoko Ono.",
    "link": "https://mitpress.mit.edu/9780262612340/words-to-be-looked-at/"
   },
   {
    "t": "Sound and Score: Essays on Sound, Score and Notation",
    "img": "https://cdn.glue.be/https%3A%2F%2Forpheusinstituut.be%2Fvolumes%2Fpublications%2FSOUND-AND-SCORE_frontcover2.jpg%3Fv%3D1520336395?dpr=2&w=400&fit=crop&s=755a294ec871fb6858385e3deee6c9d9",
    "a": "Paulo de Assis, William Brooks and Kathleen Coessens (eds)",
    "p": "Leuven University Press, 2013",
    "n": "Performers and researchers on what a score actually asks of you.",
    "link": "https://orpheusinstituut.be/en/listen-watch-read/sound-score"
   },
   {
    "t": "The Ashgate Research Companion to Experimental Music",
    "img": "https://images.routledge.com/common/jackets/crclarge/978075466/9780754662822.jpg",
    "a": "James Saunders (ed.)",
    "p": "Ashgate, 2009",
    "n": "Composers and scholars on how experimental music is made, read and taught, with interviews with many of the composers in the archive.",
    "link": "https://search.worldcat.org/search?q=The%20Ashgate%20Research%20Companion%20to%20Experimental%20Music%20James%20Saunders"
   },
   {
    "t": "Notation in New Music: A Critical Guide to Interpretation and Realisation",
    "img": "https://covers.openlibrary.org/b/id/9266944-M.jpg",
    "a": "Erhard Karkoschka",
    "p": "Universal Edition, 1972",
    "n": "A huge catalogue of the signs composers invented in the 1950s and 60s, sorted and explained. Useful when you want to borrow a symbol, or invent a better one.",
    "link": "https://search.worldcat.org/search?q=Karkoschka+Notation+in+New+Music"
   },
   {
    "t": "Audio Culture: Readings in Modern Music",
    "img": "https://covers.openlibrary.org/b/id/630244-M.jpg",
    "a": "Christoph Cox and Daniel Warner (eds)",
    "p": "Continuum, 2004",
    "n": "Short texts by the people who made the music, from Russolo and Cage to Oliveros, Eno and DJs. A good place to hear them in their own words.",
    "link": "https://search.worldcat.org/oclc/55008292"
   }
  ]
 },
 {
  "part": "thinking",
  "group": "Who gets heard",
  "q": "Whose idea of experimental are you working with, and who does it leave out?",
  "items": [
   {
    "t": "Improvised Music after 1950: Afrological and Eurological Perspectives",
    "a": "George E. Lewis",
    "p": "Black Music Research Journal, 1996",
    "n": "The essay that changed how the story is told. Lewis shows how Cage's circle and Black improvising musicians were working on the same questions, and why only one side got called experimental.",
    "link": "https://jazzstudiesonline.org/files/jso/resources/pdf/22%20Improvised%20Music%20after%201950.pdf",
    "free": true
   },
   {
    "t": "A Power Stronger Than Itself: The AACM and American Experimental Music",
    "img": "https://covers.openlibrary.org/b/id/1148177-M.jpg",
    "a": "George E. Lewis",
    "p": "University of Chicago Press, 2008",
    "n": "The history of the Association for the Advancement of Creative Musicians in Chicago, home to Wadada Leo Smith, Anthony Braxton and Muhal Richard Abrams, and to many of the scores in the archive.",
    "link": "https://search.worldcat.org/search?q=A%20Power%20Stronger%20Than%20Itself%20George%20E.%20Lewis"
   },
   {
    "t": "Experimentalism Otherwise: The New York Avant-Garde and Its Limits",
    "img": "https://webfiles.ucpress.edu/coverimage/isbn13/9780520268517.jpg",
    "a": "Benjamin Piekut",
    "p": "University of California Press, 2011",
    "n": "How \"experimental music\" became a category, and the people and music it shut out along the way.",
    "link": "https://www.ucpress.edu/books/experimentalism-otherwise/paper"
   },
   {
    "t": "Pink Noises: Women on Electronic Music and Sound",
    "img": "https://assets-us-01.kc-usercontent.com/f7ca9afb-82c2-002a-a423-84e111d5b498/4c2a5e5b-62f4-4525-9e42-d803cb929006/978-0-8223-4673-9_pr.jpg?w=400",
    "a": "Tara Rodgers",
    "p": "Duke University Press, 2010",
    "n": "Interviews with women working in electronic music and sound, from Pauline Oliveros to Pamela Z, on how they work and what got in the way.",
    "link": "https://www.dukeupress.edu/pink-noises"
   },
   {
    "t": "More Brilliant than the Sun: Adventures in Sonic Fiction",
    "img": "https://covers.openlibrary.org/b/id/448190-M.jpg",
    "a": "Kodwo Eshun",
    "p": "Quartet Books, 1998",
    "n": "Sun Ra, Detroit techno and dub as theory in their own right. A reminder that radical ideas about sound did not only happen in concert halls.",
    "link": "https://archive.org/details/morebrillianttha00eshu",
    "borrow": true
   },
   {
    "t": "The Sonic Color Line: Race and the Cultural Politics of Listening",
    "img": "https://covers.openlibrary.org/b/id/8897538-M.jpg",
    "a": "Jennifer Lynn Stoever",
    "p": "NYU Press, 2016",
    "n": "How listening itself is shaped by race, and who gets heard as noise.",
    "link": "https://nyupress.org/9781479889341/the-sonic-color-line/"
   },
   {
    "t": "Hungry Listening: Resonant Theory for Indigenous Sound Studies",
    "img": "https://minnesota-us.imgix.net/covers/9781517907693.jpg?auto=format&w=300",
    "a": "Dylan Robinson",
    "p": "University of Minnesota Press, 2020",
    "n": "A Stó:lō scholar on how settler listening takes from what it hears. Something to sit with before you treat any place as raw material.",
    "link": "https://www.upress.umn.edu/9781517907693/hungry-listening/"
   }
  ]
 }
];

/* short lines to take into a piece: each checked against its source, one link each */
window.QUOTES = [
 {
  "q": "…tell me the word and its place, which will be edited on the world map.",
  "who": "Mieko Shiomi",
  "src": "Spatial Poem No. 1, sent by post, 1965",
  "link": "https://collection.qagoma.qld.gov.au/node/48876"
 },
 {
  "q": "Nothing is a mistake. There’s no win and no fail, there’s only make.",
  "who": "Corita Kent",
  "src": "Some Rules for Students and Teachers, 1967–68",
  "link": "https://www.themarginalian.org/2012/08/10/10-rules-for-students-and-teachers-john-cage-corita-kent/"
 },
 {
  "q": "…a dream two people dream together is a reality.",
  "who": "Yoko Ono",
  "src": "Grapefruit, 1964",
  "link": "https://www.themarginalian.org/2012/10/30/yoko-ono-grapefruit/"
 },
 {
  "q": "Anything goes if and only if you are listening.",
  "who": "Pauline Oliveros",
  "src": "The Roots of the Moment",
  "link": "https://users.drew.edu/nlowrey/mus-101/texts/roots_of_moment.html"
 },
 {
  "q": "…learning how to share and to be non-partial towards each other.",
  "who": "Wadada Leo Smith",
  "src": "in 15 Questions, 2021",
  "link": "https://15questions.net/interview/wadada-leo-smith-shares-his-creative-process/"
 },
 {
  "q": "The sound should be a picture of the score, not vice versa.",
  "who": "Cornelius Cardew",
  "src": "Treatise Handbook, 1971",
  "link": "https://www.sheetmusicplus.com/en/product/treatise-handbook-1012013.html"
 },
 {
  "q": "Part of telling your own story is developing your own ‘sound.’",
  "who": "George E. Lewis",
  "src": "Improvised Music after 1950, 1996",
  "link": "https://www.jazzstudiesonline.org/node/286"
 },
 {
  "q": "Improvisation fosters independence and cooperation; it is multilingual…",
  "who": "Nicole Mitchell",
  "src": "in conversation with Ellen Waterman, 2008",
  "link": "https://herbalpertawards.org/node/951"
 },
 {
  "q": "Because when you improvise you go into an area that you haven’t been before.",
  "who": "Abdullah Ibrahim",
  "src": "talking to Forbes Africa, 2023",
  "link": "https://abdullahibrahim.co.za/?p=1935"
 },
 {
  "q": "Nature is music; music is nature. There is no difference. Everything is music.",
  "who": "Hermeto Pascoal",
  "src": "talking to Qwest TV",
  "link": "https://qwest.tv/posts/hermeto-pascoal-music-man"
 },
 {
  "q": "Whatever diminishes constraint, diminishes strength.",
  "who": "Igor Stravinsky",
  "src": "Poetics of Music, 1947",
  "link": "https://hasegawa.research.mcgill.ca/pdf/Hasegawa-Creating_with_Constraints_2022.pdf"
 },
 {
  "q": "A soundwalk is any excursion whose main purpose is listening to the environment.",
  "who": "Hildegard Westerkamp",
  "src": "Soundwalking, 1974",
  "link": "https://econtact.ca/4_3/Soundwalking.html"
 }
];

window.THEMES = [
  ["page", "Drawn on the page"], ["words", "Words and events"], ["together", "Playing together"],
  ["place", "Place and listening"], ["machine", "Drawings machines play"], ["beyond", "Beyond the page"]
];
