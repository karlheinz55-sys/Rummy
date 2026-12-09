// Slimkop question bank: 6 categories, 540 questions (lots of South African ones).
// One line each: CATEGORY|question|right answer|wrong|wrong|wrong
// Categories: PL Places · SH Showtime · HI History · SN Science & Nature · SP Sport & Leisure · MZ Mzansi
// Add questions by adding lines (keep the 6 parts). Answers are shuffled when shown.
const RAW=`MZ|What is South Africa's national animal?|Springbok|Lion|Kudu|Elephant
MZ|What is South Africa's national flower?|King protea|Bird of paradise|Arum lily|Jacaranda
MZ|How many official languages does South Africa have (since 2023)?|12|11|9|10
MZ|Which city is South Africa's legislative capital, where Parliament sits?|Cape Town|Pretoria|Bloemfontein|Johannesburg
MZ|Which city is South Africa's judicial capital?|Bloemfontein|Pretoria|Cape Town|Durban
MZ|In what year was Nelson Mandela released from prison?|1990|1985|1994|1988
MZ|On which island was Nelson Mandela imprisoned for 18 years?|Robben Island|Dassen Island|Seal Island|Bird Island
MZ|In what year did South Africa hold its first democratic election?|1994|1990|1996|1992
MZ|On which date is Freedom Day celebrated?|27 April|16 June|24 September|9 August
MZ|Heritage Day, also known as National Braai Day, is on which date?|24 September|16 December|27 April|21 March
MZ|The 16 June 1976 student uprising, remembered on Youth Day, began in which township?|Soweto|Sharpeville|Alexandra|Langa
MZ|What is the highest mountain in South Africa?|Mafadi|Table Mountain|Champagne Castle|Cathedral Peak
MZ|What is the longest river in South Africa?|Orange River|Limpopo River|Vaal River|Tugela River
MZ|Which is the smallest South African province by area?|Gauteng|KwaZulu-Natal|Mpumalanga|North West
MZ|Which is the largest South African province by area?|Northern Cape|Eastern Cape|Limpopo|Free State
MZ|How many provinces does South Africa have?|9|8|10|7
MZ|Which ocean washes the beaches of Durban?|Indian Ocean|Atlantic Ocean|Southern Ocean|Pacific Ocean
MZ|Which South African churchman won the Nobel Peace Prize in 1984?|Desmond Tutu|Trevor Huddleston|Allan Boesak|Njongonkulu Ndungane
MZ|How many Rugby World Cups had the Springboks won by the end of 2023?|4|3|2|5
MZ|Which team did the Springboks beat in the 1995 Rugby World Cup final?|New Zealand|England|Australia|France
MZ|What is the nickname of South Africa's men's national soccer team?|Bafana Bafana|Banyana Banyana|Amabokoboko|The Proteas
MZ|What world first did Dr Chris Barnard perform at Groote Schuur Hospital in 1967?|A human heart transplant|A kidney transplant|A test-tube baby|A face transplant
MZ|In South African slang, what does "lekker" mean?|Nice or great|Tired|Hungry|Angry
MZ|In South Africa, what is a "robot"?|A traffic light|A cash machine|A minibus taxi|A cellphone
MZ|Bunny chow – curry in a hollowed-out loaf – comes from which city?|Durban|Cape Town|Johannesburg|Gqeberha
MZ|Which city is known as Egoli, the "City of Gold"?|Johannesburg|Kimberley|Pretoria|Polokwane
MZ|Boulders Beach near Simon's Town is famous for which animals?|African penguins|Seals|Flamingos|Turtles
MZ|Which South African comedian hosted The Daily Show in the USA from 2015 to 2022?|Trevor Noah|Loyiso Gola|Riaad Moosa|Marc Lottering
MZ|Who won 400 m gold at the 2016 Rio Olympics, breaking the world record?|Wayde van Niekerk|Akani Simbine|Caster Semenya|LJ van Zyl
MZ|The Comrades Marathon is run between Durban and which city?|Pietermaritzburg|Ballito|Richards Bay|Port Shepstone
MZ|The biggest gem diamond ever found was dug up near Pretoria in 1905. What is it called?|The Cullinan|The Koh-i-Noor|The Hope|The Excelsior
MZ|In which town is the famous "Big Hole" diamond mine?|Kimberley|Cullinan|Barberton|Pilgrim's Rest
MZ|Who was the first Black Test captain of the Springboks?|Siya Kolisi|Bryan Habana|Chester Williams|Makazole Mapimpi
MZ|What animal is a dassie?|A rock hyrax|A meerkat|A mongoose|A ground squirrel
MZ|Which South African DJ won a Grammy in 2022 for Best Dance/Electronic Album?|Black Coffee|DJ Maphorisa|Kabza De Small|Master KG
MZ|Which artist had the 2020 worldwide dance hit "Jerusalema"?|Master KG|Black Coffee|Sho Madjozi|Nasty C
MZ|Which South African singer, known as "Mama Africa", recorded "Pata Pata"?|Miriam Makeba|Brenda Fassie|Yvonne Chaka Chaka|Letta Mbulu
MZ|At which station was Mahatma Gandhi thrown off a train in 1893?|Pietermaritzburg|Durban|Ladysmith|Johannesburg
MZ|In which year did Jan van Riebeeck arrive at the Cape?|1652|1488|1702|1806
MZ|Which country is completely surrounded by South Africa?|Lesotho|Eswatini|Botswana|Zimbabwe
MZ|The Zulu kingdom was built up into a great power by which king in the early 1800s?|Shaka|Cetshwayo|Dingane|Moshoeshoe
MZ|What is South Africa's currency?|Rand|Pula|Kwacha|Shilling
MZ|Rooibos tea comes mainly from which mountain area?|Cederberg|Drakensberg|Magaliesberg|Outeniqua
SN|How many days are there in a leap year?|366|365|364|367
SN|How many sides does a hexagon have?|6|5|7|8
SH|Which colour do you get by mixing blue and yellow?|Green|Purple|Orange|Brown
SN|How many minutes are there in a day?|1440|1240|1400|1460
PL|How many continents are there?|7|5|6|8
SH|Who painted the Mona Lisa?|Leonardo da Vinci|Michelangelo|Raphael|Vincent van Gogh
SH|How many strings does a standard guitar have?|6|4|5|7
SN|How many legs does a spider have?|8|6|10|12
PL|Which language has the most native speakers in the world?|Mandarin Chinese|English|Spanish|Hindi
SN|What is the hardest natural substance?|Diamond|Gold|Iron|Quartz
SN|How many hours are there in a week?|168|148|172|144
SN|What do you call a baby kangaroo?|A joey|A kid|A cub|A pup
SP|How many players are on the field for one soccer team?|11|10|12|9
SN|Which gas do plants take in from the air to make food?|Carbon dioxide|Oxygen|Nitrogen|Helium
SN|What is the chemical symbol for gold?|Au|Ag|Go|Gd
SN|What is the fastest land animal?|Cheetah|Lion|Springbok|Greyhound
SN|What is the largest animal that has ever lived?|Blue whale|African elephant|Whale shark|Brachiosaurus
SN|How many bones are there in an adult human body?|206|186|226|306
SN|What is the closest star to Earth?|The Sun|Proxima Centauri|Sirius|The North Star
SN|Which planet is known as the Red Planet?|Mars|Venus|Jupiter|Mercury
SN|Which is the largest planet in our solar system?|Jupiter|Saturn|Neptune|Earth
SN|At sea level, water boils at how many degrees Celsius?|100|90|110|120
SN|Which planet is famous for its big, bright rings?|Saturn|Mars|Uranus|Mercury
SN|How many hearts does an octopus have?|3|1|2|8
SN|Which blood type is known as the universal donor?|O negative|AB positive|A positive|B negative
SN|What is the tallest animal in the world?|Giraffe|Elephant|Ostrich|Camel
SN|What does a caterpillar turn into?|A butterfly or moth|A beetle|A dragonfly|A bee
SN|What is H₂O better known as?|Water|Salt|Hydrogen gas|Air
PL|Which river is traditionally listed as the longest in the world?|Nile|Amazon|Congo|Mississippi
PL|What is the largest hot desert in the world?|Sahara|Kalahari|Gobi|Namib
PL|What is the capital of Kenya?|Nairobi|Mombasa|Kampala|Dodoma
PL|What is the capital of Namibia?|Windhoek|Walvis Bay|Swakopmund|Gaborone
PL|What is the capital of Botswana?|Gaborone|Francistown|Maun|Windhoek
PL|Victoria Falls is on which river?|Zambezi|Limpopo|Okavango|Congo
PL|What is the highest mountain in Africa?|Kilimanjaro|Mount Kenya|Mafadi|Mount Stanley
PL|What is the largest country in the world by area?|Russia|Canada|China|USA
PL|Which country is shaped like a boot?|Italy|Greece|Portugal|Chile
PL|Which is the largest ocean?|Pacific|Atlantic|Indian|Arctic
PL|What is the capital of Mozambique?|Maputo|Beira|Harare|Lilongwe
PL|What is the capital of Australia?|Canberra|Sydney|Melbourne|Perth
PL|What is the capital of Canada?|Ottawa|Toronto|Vancouver|Montreal
PL|In which country would you find the ancient pyramids of Giza?|Egypt|Mexico|Sudan|Morocco
PL|What is the capital of Japan?|Tokyo|Kyoto|Osaka|Seoul
SP|How many players does a rugby union team have on the field?|15|13|11|12
SP|How many balls are there in an over in cricket?|6|5|8|10
SP|Roughly how long is a marathon?|42.2 km|40 km|45 km|38.5 km
SP|How many rings are on the Olympic flag?|5|4|6|7
SP|In tennis, what is a score of zero called?|Love|Nil|Duck|Zip
SP|Which country hosted the 2010 FIFA World Cup?|South Africa|Brazil|Germany|Nigeria
SP|How many points is a try worth in rugby union?|5|3|4|7
SP|In golf, what is a score of one under par on a hole called?|Birdie|Eagle|Bogey|Albatross
SP|In which sport would you do a slam dunk?|Basketball|Volleyball|Netball|Water polo
SP|How many holes are there on a standard golf course?|18|9|12|21
SP|Which South African golfer is nicknamed "The Big Easy"?|Ernie Els|Retief Goosen|Gary Player|Louis Oosthuizen
SP|How many players from each team are on court in netball?|7|5|6|9
SP|What is the highest score possible with three darts?|180|150|170|200
SP|In cricket, what is it called when a batter is out for zero?|A duck|A golden egg|A blank|A nought
HI|In what year did World War II end?|1945|1944|1939|1950
HI|Who was the first person to walk on the Moon?|Neil Armstrong|Buzz Aldrin|Yuri Gagarin|John Glenn
HI|In what year did people first land on the Moon?|1969|1965|1972|1959
HI|Which famous ship sank in 1912 after hitting an iceberg?|Titanic|Lusitania|Britannic|Queen Mary
HI|Who was the first President of the United States?|George Washington|Abraham Lincoln|Thomas Jefferson|John Adams
HI|In which year did the Berlin Wall fall?|1989|1991|1985|1979
HI|Which civilisation built Machu Picchu in Peru?|Inca|Aztec|Maya|Olmec
HI|Which Portuguese explorer was the first European to sail around the Cape, in 1488?|Bartolomeu Dias|Vasco da Gama|Ferdinand Magellan|Christopher Columbus
HI|Which country gave the Statue of Liberty to the USA?|France|England|Spain|Italy
HI|Who was Britain's Prime Minister for most of World War II?|Winston Churchill|Neville Chamberlain|Clement Attlee|Margaret Thatcher
HI|Julius Caesar was a leader of which ancient empire or republic?|Rome|Greece|Egypt|Persia
SP|What is the main ingredient of guacamole?|Avocado|Pea|Cucumber|Green pepper
MZ|What is biltong?|Dried, cured meat|A sweet pastry|A maize porridge|A spicy relish
MZ|Koeksisters are dunked in what after frying?|Cold sugar syrup|Chocolate sauce|Custard|Honey and cream
MZ|What is traditionally baked on top of bobotie?|An egg and milk topping|Grated cheese|Mashed potato|Puff pastry
MZ|What is pap made from?|Maize meal|Rice|Cassava|Oats
SP|Which nut is used to make marzipan?|Almond|Peanut|Cashew|Walnut
SP|What is the main ingredient in hummus?|Chickpeas|Lentils|Butter beans|Peas
SP|Which fruit wears its seeds on the outside?|Strawberry|Raspberry|Kiwi|Fig
SP|Real champagne comes from a region of which country?|France|Italy|Spain|Germany
MZ|What is melktert in English?|Milk tart|Honey cake|Sweet bread|Butter biscuit
SP|Which country is the home of pizza?|Italy|Greece|USA|France
SP|Sushi is made with rice flavoured with what?|Vinegar|Lemon juice|Soy sauce|Coconut milk
MZ|Chakalaka is a South African what?|Spicy vegetable relish|Fried dough ball|Dried sausage|Sweet pudding
SH|Which band recorded "Hey Jude"?|The Beatles|The Rolling Stones|Queen|ABBA
SH|How many books are in the main Harry Potter series?|7|5|6|8
SH|What is the name of the cowboy toy in Toy Story?|Woody|Buzz|Jessie|Rex
SH|In The Lion King, what is Simba's father called?|Mufasa|Scar|Rafiki|Zazu
SH|How many keys does a standard piano have?|88|76|92|100
SH|Who wrote Romeo and Juliet?|William Shakespeare|Charles Dickens|Jane Austen|Oscar Wilde
SH|Which Disney film has the song "Let It Go"?|Frozen|Moana|Tangled|Encanto
SH|What colour is Shrek?|Green|Blue|Brown|Grey
SH|Who is Mickey Mouse's girlfriend?|Minnie Mouse|Daisy Duck|Clarabelle Cow|Olive Oyl
SH|How many musicians are there in a quartet?|4|3|5|6
SH|Which film features the line "I'll be back"?|The Terminator|Rocky|Top Gun|Jaws
PL|Chapman's Peak Drive runs between Hout Bay and…|Noordhoek|Simon's Town|Camps Bay|Muizenberg
PL|Which town is famous for whale-watching right from the cliffs?|Hermanus|Bethlehem|Upington|Bela-Bela
PL|Which national road is the long one from Cape Town to Johannesburg?|N1|N2|N3|N7
PL|The N3 links Johannesburg with which city?|Durban|Cape Town|Bloemfontein|Polokwane
PL|Which mountains does the famous Sani Pass climb?|The Drakensberg|The Cederberg|The Swartberg|The Outeniqua Mountains
PL|Which national road runs along the Garden Route?|N2|N1|N4|N7
PL|Which Free State town holds a famous Cherry Festival?|Ficksburg|Ceres|Clarens|Tulbagh
PL|Bourke's Luck Potholes are in which canyon?|Blyde River Canyon|Fish River Canyon|Oribi Gorge|Storms River Gorge
PL|The Augrabies Falls are on which river?|Orange River|Vaal River|Limpopo River|Tugela River
PL|Which Karoo town has the Valley of Desolation right next to it?|Graaff-Reinet|Prince Albert|Sutherland|Calvinia
PL|Where will you find the giant SALT telescope and the darkest night skies?|Sutherland|Calitzdorp|Upington|Hanover
PL|In which city are the Union Buildings?|Pretoria|Cape Town|Johannesburg|Bloemfontein
PL|What was Gqeberha called before?|Port Elizabeth|East London|Port Alfred|Port Nolloth
PL|The Storms River Mouth suspension bridge is in which part of the Garden Route National Park?|Tsitsikamma|Addo|Golden Gate|Karoo National Park
PL|Which national park near Gqeberha is famous for its elephants?|Addo|Golden Gate|Mountain Zebra|Augrabies
PL|Golden Gate Highlands National Park is near which arty little town?|Clarens|Parys|Dullstroom|Greyton
PL|Which Mpumalanga town is famous for trout fishing and chilly weather?|Dullstroom|Hazyview|Graskop|Barberton
PL|Which Garden Route town is known for "The Heads"?|Knysna|George|Mossel Bay|Wilderness
PL|Which Eastern Cape town has the "Big Pineapple"?|Bathurst|Tzaneen|Hluhluwe|Port Alfred
PL|In which province is Mapungubwe, the World Heritage site?|Limpopo|Northern Cape|North West|KwaZulu-Natal
PL|Which mountain pass links Oudtshoorn and Prince Albert?|Swartberg Pass|Sani Pass|Van Reenen's Pass|Long Tom Pass
PL|Van Reenen's Pass is on which highway?|N3|N1|N2|N4
PL|Which Route 62 town is known for its hot springs?|Montagu|Ceres|Langebaan|Darling
PL|Which West Coast lagoon town is a favourite for kitesurfing?|Langebaan|Knysna|St Lucia|Kleinmond
PL|What is Namaqualand famous for in early spring?|Carpets of wild flowers|Snow|Whale sharks|Cherry blossoms
PL|Which KwaZulu-Natal estuary town has hippos wandering its streets at night?|St Lucia|Umhlanga|Margate|Ballito
PL|Which city is called the "Jacaranda City"?|Pretoria|Bloemfontein|Polokwane|Mahikeng
PL|Which city is nicknamed "the Mother City"?|Cape Town|Durban|Pretoria|Stellenbosch
PL|Which city is known as the "City of Roses"?|Bloemfontein|George|Stellenbosch|Pietermaritzburg
PL|Pilgrim's Rest was built during which kind of rush?|A gold rush|A diamond rush|A copper rush|A wool boom
PL|Which national road goes from Pretoria to the Zimbabwe border at Beitbridge?|N1|N4|N3|N12
PL|The Bloukrans Bridge bungee jump is next to which road?|N2|N1|N7|R62
PL|Which Northern Cape town on the Orange River is famous for its scorching summers?|Upington|Springbok|Colesberg|De Aar
PL|The town of Springbok is the main town of which flower region?|Namaqualand|The Overberg|The Boland|The Lowveld
PL|Which famous waterfall can you see near Howick in KwaZulu-Natal?|Howick Falls|Lisbon Falls|Mac-Mac Falls|Augrabies Falls
PL|Which is South Africa's largest city by population?|Johannesburg|Cape Town|Durban|Pretoria
PL|Which town is home to the Cango Caves?|Oudtshoorn|Knysna|Robertson|Montagu
PL|Which Free State town on the Vaal River is popular for river rafting?|Parys|Kroonstad|Welkom|Sasolburg
PL|Which coastal city is home to uShaka Marine World?|Durban|Gqeberha|Cape Town|East London
PL|Which town is the "gateway" to the Cederberg and famous for rooibos?|Clanwilliam|Vredendal|Piketberg|Citrusdal
PL|Muizenberg's famous surfing beach lies on which bay?|False Bay|Table Bay|Algoa Bay|Walker Bay
HI|Which giant bronze statue once stood at the harbour of Rhodes?|The Colossus|The Sphinx|The Great Lighthouse|The Golden Bull
HI|Who was the first woman to fly solo across the Atlantic Ocean?|Amelia Earhart|Amy Johnson|Bessie Coleman|Valentina Tereshkova
HI|Which wall did the Romans build across northern England?|Hadrian's Wall|The Great Wall|Caesar's Wall|Nero's Wall
HI|In which year did Christopher Columbus first reach the Americas?|1492|1488|1502|1519
HI|Who crowned himself Emperor of the French in 1804?|Napoleon Bonaparte|Louis XIV|Charlemagne|Louis XVI
HI|Which queen reigned over Britain for more than 70 years until 2022?|Elizabeth II|Victoria|Elizabeth I|Mary II
HI|In which year did the Great Fire of London happen?|1666|1066|1766|1599
HI|What was the name of the ship that carried the Pilgrims to America in 1620?|Mayflower|Santa Maria|Endeavour|Golden Hind
HI|Which young Egyptian pharaoh's tomb was found almost untouched in 1922?|Tutankhamun|Ramesses II|Khufu|Akhenaten
HI|Which Roman town was buried by the eruption of Mount Vesuvius in AD 79?|Pompeii|Ostia|Verona|Carthage
HI|Who was the first person to travel into space, in 1961?|Yuri Gagarin|Neil Armstrong|Alan Shepard|John Glenn
HI|What was the name of the first artificial satellite, launched in 1957?|Sputnik 1|Explorer 1|Vostok 1|Apollo 1
HI|Which US president was shot in Dallas in 1963?|John F. Kennedy|Abraham Lincoln|Richard Nixon|Lyndon Johnson
HI|Who gave the famous "I Have a Dream" speech in 1963?|Martin Luther King Jr.|Malcolm X|Barack Obama|Rosa Parks
HI|In which year did World War I begin?|1914|1912|1916|1918
HI|Genghis Khan founded which empire?|The Mongol Empire|The Ottoman Empire|The Persian Empire|The Roman Empire
HI|In which country did the Renaissance begin?|Italy|France|England|Spain
HI|Who built the first European printing press with movable type, around 1440?|Johannes Gutenberg|William Caxton|Leonardo da Vinci|Martin Luther
HI|Which French queen is famous for supposedly saying "Let them eat cake"?|Marie Antoinette|Joan of Arc|Catherine de' Medici|Josephine
HI|In which year did the French Revolution begin?|1789|1776|1815|1848
HI|In which year did the United States declare independence?|1776|1789|1812|1620
HI|Who led the Soviet Union during World War II?|Joseph Stalin|Vladimir Lenin|Nikita Khrushchev|Leon Trotsky
HI|Which nurse was known as "The Lady with the Lamp"?|Florence Nightingale|Mary Seacole|Edith Cavell|Clara Barton
HI|What do we call the long, narrow wooden ships of the Vikings?|Longships|Galleons|Junks|Dhows
HI|Which people built the great city of Tenochtitlan, where Mexico City stands today?|The Aztecs|The Incas|The Maya|The Olmecs
HI|Who was the first woman to become Prime Minister of the United Kingdom?|Margaret Thatcher|Theresa May|Liz Truss|Queen Victoria
HI|Which French heroine was known as "the Maid of Orléans"?|Joan of Arc|Marie Curie|Anne Boleyn|Catherine the Great
HI|Whose expedition was the first to sail all the way around the world (1519–1522)?|Ferdinand Magellan's|Vasco da Gama's|James Cook's|Francis Drake's
HI|In 1498 Vasco da Gama became the first European to sail around Africa to which country?|India|China|Brazil|Japan
HI|Which teenage girl kept a famous diary while hiding from the Nazis in Amsterdam?|Anne Frank|Helen Keller|Malala Yousafzai|Edith Piaf
HI|Who became the first Black President of the United States in 2009?|Barack Obama|Colin Powell|Jesse Jackson|Joe Biden
HI|Mahatma Gandhi led which country's struggle for independence, won in 1947?|India|Pakistan|Sri Lanka|Kenya
HI|In which country were the ancient Olympic Games held?|Greece|Italy|Egypt|Turkey
HI|What is the city of Constantinople called today?|Istanbul|Ankara|Athens|Cairo
HI|Which is the only one of the Seven Wonders of the Ancient World still standing?|The Great Pyramid of Giza|The Colossus of Rhodes|The Lighthouse of Alexandria|The Hanging Gardens of Babylon
HI|The Cold War was mainly a stand-off between the USA and which country?|The Soviet Union|China|Germany|Cuba
HI|Which African country was never colonised, apart from a short Italian occupation from 1936 to 1941?|Ethiopia|Kenya|Nigeria|Ghana
HI|In 1957, which became the first country south of the Sahara to win independence from Britain?|Ghana|Kenya|Nigeria|Zambia
HI|Who was Kenya's first president?|Jomo Kenyatta|Daniel arap Moi|Julius Nyerere|Kenneth Kaunda
HI|What was Zimbabwe called before 1980?|Rhodesia|Nyasaland|Bechuanaland|Tanganyika
HI|Which Egyptian city had the most famous library of the ancient world?|Alexandria|Cairo|Luxor|Aswan
HI|In which year did South Africa become a republic?|1961|1948|1910|1994
HI|In which year was the Union of South Africa formed?|1910|1902|1925|1961
HI|Who shared the 1993 Nobel Peace Prize with Nelson Mandela?|F.W. de Klerk|Desmond Tutu|Thabo Mbeki|Oliver Tambo
HI|In which year did the Sharpeville massacre take place?|1960|1976|1952|1985
HI|In which year did the Anglo-Boer War (South African War) end?|1902|1899|1910|1914
HI|In 1879 a British army was defeated at Isandlwana by which nation?|The Zulu|The Xhosa|The Boers|The Basotho
HI|The Battle of Blood River (Ncome) was fought on 16 December of which year?|1838|1820|1856|1879
HI|Which company set up a refreshment station at the Cape in 1652?|The Dutch East India Company|The British East India Company|The Hudson's Bay Company|The Royal African Company
HI|The Freedom Charter was adopted in 1955 at Kliptown, which is part of which township?|Soweto|Sharpeville|Alexandra|Langa
HI|Steve Biko is best known as a leader of which movement?|Black Consciousness|The Defiance Campaign|The Pan Africanist Congress|The United Democratic Front
HI|Which ancient kingdom in Limpopo is famous for a small golden rhino?|Mapungubwe|Great Zimbabwe|Kush|The Mali Empire
HI|Which architect designed the Union Buildings in Pretoria?|Herbert Baker|Edwin Lutyens|Christopher Wren|Le Corbusier
HI|In which year did about 20 000 women march to the Union Buildings, remembered on Women's Day?|1956|1960|1976|1994
HI|Which troopship sank off England in 1917, taking over 600 men of the South African Native Labour Corps with it?|SS Mendi|SS Waratah|HMS Birkenhead|RMS Lusitania
HI|Which president unbanned the ANC and announced Mandela's release in February 1990?|F.W. de Klerk|P.W. Botha|John Vorster|Hendrik Verwoerd
HI|In which year did the National Party come to power and start apartheid laws?|1948|1910|1961|1936
HI|In which year did the Witwatersrand gold rush begin?|1886|1867|1899|1902
HI|Who was the first Prime Minister of the Union of South Africa?|Louis Botha|Jan Smuts|Paul Kruger|Cecil Rhodes
HI|Paul Kruger was president of which republic?|The South African Republic (Transvaal)|The Orange Free State|Natalia|The Cape Colony
HI|In which ancient city were the famous Hanging Gardens said to be?|Babylon|Athens|Rome|Carthage
HI|In which year was the Magna Carta sealed in England?|1215|1066|1415|1315
HI|Which English king had six wives?|Henry VIII|Henry V|Richard III|Charles I
HI|What was the war between the northern and southern US states from 1861 to 1865 called?|The American Civil War|The War of Independence|The War of 1812|The Mexican War
HI|Who wrote The Communist Manifesto together with Friedrich Engels?|Karl Marx|Vladimir Lenin|Joseph Stalin|Leon Trotsky
HI|The D-Day landings of June 1944 took place on the beaches of which French region?|Normandy|Brittany|Provence|Flanders
HI|Which ancient people built the pyramids at Chichén Itzá in Mexico?|The Maya|The Incas|The Aztecs|The Egyptians
HI|Who was the British king during most of World War II?|George VI|Edward VIII|George V|Edward VII
HI|Which Zulu king defeated the British at Isandlwana?|Cetshwayo|Shaka|Dingane|Dinuzulu
HI|Which British mining magnate gave his name to Rhodesia?|Cecil John Rhodes|Barney Barnato|Alfred Beit|Leander Starr Jameson
HI|What did the 1913 Natives Land Act do?|Kept most land for white ownership only|Gave all South Africans the vote|Ended the pass laws|Set up the homelands' independence
HI|What was the name of the forced removal area in central Cape Town, now a museum?|District Six|Sophiatown|Cato Manor|Lady Selborne
HI|Which Johannesburg suburb was bulldozed in the 1950s and renamed Triomf?|Sophiatown|Alexandra|Vrededorp|Fietas
SN|What is the chemical symbol for sodium?|Na|So|Sd|Sm
SN|Which part of a plant takes up water from the soil?|The roots|The leaves|The flowers|The bark
SN|How many planets are there in our solar system?|8|9|7|10
SN|Which planet is closest to the Sun?|Mercury|Venus|Mars|Earth
SN|At what temperature in Fahrenheit does water freeze?|32 °F|0 °F|100 °F|212 °F
SN|Which force pulls things down towards the ground?|Gravity|Magnetism|Friction|Static electricity
SN|Which scientist came up with the theory of relativity?|Albert Einstein|Isaac Newton|Stephen Hawking|Galileo Galilei
SN|Which scientist wrote the three laws of motion?|Isaac Newton|Albert Einstein|Charles Darwin|Nikola Tesla
SN|What is the largest organ of the human body?|The skin|The liver|The brain|The lungs
SN|In which part of your body is the smallest bone?|The ear|The nose|The little toe|The little finger
SN|Which part of a cell is called its "powerhouse"?|The mitochondria|The nucleus|The cell wall|The ribosome
SN|Sunlight on your skin helps your body make which vitamin?|Vitamin D|Vitamin C|Vitamin A|Vitamin B12
SN|Roughly how fast does light travel?|300 000 km per second|300 km per second|30 000 km per second|3 000 000 km per second
SN|What is the centre of an atom called?|The nucleus|The electron|The shell|The core
SN|Which gas makes up most of the air we breathe?|Nitrogen|Oxygen|Carbon dioxide|Argon
SN|What is the pH of pure water?|7|0|1|14
SN|Which metal is a liquid at room temperature?|Mercury|Lead|Tin|Aluminium
SN|What do bees collect from flowers to make honey?|Nectar|Pollen|Sap|Dew
SN|How many legs does an insect have?|6|8|4|10
SN|What is a group of lions called?|A pride|A pack|A herd|A troop
SN|Which bird lays the biggest eggs?|The ostrich|The emu|The albatross|The eagle
SN|Which is the only mammal that can truly fly?|The bat|The flying squirrel|The sugar glider|The colugo
SN|What do we call an animal that eats only plants?|A herbivore|A carnivore|An omnivore|An insectivore
SN|How many chambers does the human heart have?|4|2|3|6
SN|Which organs clean your blood and make urine?|The kidneys|The liver|The lungs|The spleen
SN|What is the name of our galaxy?|The Milky Way|Andromeda|The Large Magellanic Cloud|The Whirlpool
SN|What mainly causes the tides in the sea?|The Moon's gravity|The wind|Earthquakes|Underwater volcanoes
SN|Which planet is tipped over and spins on its side?|Uranus|Neptune|Venus|Saturn
SN|Which is the hottest planet in our solar system?|Venus|Mercury|Mars|Jupiter
SN|Who discovered penicillin in 1928?|Alexander Fleming|Louis Pasteur|Marie Curie|Joseph Lister
SN|Marie Curie won two Nobel Prizes for her work on what?|Radioactivity|Electricity|Vaccines|Genetics
SN|What kind of animal is a Komodo dragon?|A lizard|A snake|A crocodile|A dinosaur
SN|Which big cat cannot pull its claws all the way in?|The cheetah|The leopard|The lion|The caracal
SN|Which of these is NOT one of the Big Five?|Cheetah|Lion|Leopard|Buffalo
SN|What do koalas eat?|Eucalyptus leaves|Bamboo|Acacia pods|Grass
SN|Which animal is called "the ship of the desert"?|The camel|The horse|The oryx|The ostrich
SN|Which giant radio telescope is being built in the Karoo and in Australia?|The Square Kilometre Array (SKA)|The Hubble Telescope|The James Webb Telescope|The Arecibo Telescope
SN|What is the biggest fish in the sea?|The whale shark|The great white shark|The manta ray|The blue marlin
SN|In 1938 a "living fossil" coelacanth was caught off which South African town?|East London|Mossel Bay|Durban|Knysna
SN|The famous fossil skull "Mrs Ples" was found at which site?|Sterkfontein Caves|Blombos Cave|Cango Caves|Wonderwerk Cave
SN|A rhino's horn is made of the same stuff as what?|Your fingernails|Bone|Elephant ivory|Teeth
SN|What does a seismograph measure?|Earthquakes|Wind speed|Rainfall|Air pressure
SN|What are clouds made of?|Tiny water droplets or ice crystals|Smoke|Dust only|Steam from kettles
SN|How many teeth does an adult human usually have?|32|28|30|36
SN|Which blood cells fight germs?|White blood cells|Red blood cells|Platelets|Plasma cells
SN|What is the study of weather called?|Meteorology|Geology|Astronomy|Ecology
SN|What shape is each cell of a honeycomb?|A hexagon|A square|A circle|A triangle
SN|What is the square root of 144?|12|14|11|16
SN|What is 15% of 200?|30|15|20|25
SN|What is the next prime number after 7?|11|9|10|13
SN|Who came up with the theory of evolution by natural selection?|Charles Darwin|Gregor Mendel|Isaac Newton|Louis Pasteur
SN|Who patented the telephone in 1876?|Alexander Graham Bell|Thomas Edison|Nikola Tesla|Guglielmo Marconi
SN|Which green substance do plants use to catch sunlight?|Chlorophyll|Keratin|Melanin|Haemoglobin
SN|Which garden lizard can change colour and has eyes that move separately?|The chameleon|The gecko|The skink|The agama
SN|Which bird is the fastest animal on Earth when it dives?|The peregrine falcon|The golden eagle|The swift|The ostrich
SN|How many arms does a starfish usually have?|5|4|6|8
SN|What is a baby frog called?|A tadpole|A kit|A cygnet|A fry
SN|What do we call melted rock that flows out of a volcano?|Lava|Ash|Granite|Basalt
SN|Which of these is a mammal?|Dolphin|Shark|Tuna|Octopus
SN|The ozone layer protects us from what?|The Sun's ultraviolet rays|Meteors|Acid rain|Radio waves
SN|How many degrees are there in a right angle?|90|45|180|100
SN|How many sides does an octagon have?|8|6|10|12
SN|What is the freezing point of water in Celsius?|0 °C|32 °C|−10 °C|4 °C
SN|Which planet has a Great Red Spot, a storm bigger than Earth?|Jupiter|Mars|Saturn|Neptune
SN|How long does the Earth take to spin once on its axis?|About 24 hours|About 12 hours|About 365 days|About 28 days
SN|What is the common name for sodium chloride?|Table salt|Baking soda|Chalk|Vinegar
SN|Which animal is the largest land animal?|The African elephant|The white rhino|The hippo|The giraffe
SN|What do caterpillars of the mopane moth become in South African kitchens?|Mopane worms, a tasty snack|Silk|Honey|Medicine for colds
SN|Which bird found in South Africa is one of the heaviest flying birds in the world?|The kori bustard|The ostrich|The secretary bird|The blue crane
SN|What is the lightest element?|Hydrogen|Helium|Oxygen|Carbon
SN|What do we call animals that are active at night?|Nocturnal|Diurnal|Migratory|Dormant
SP|How long is an Olympic swimming pool?|50 m|25 m|100 m|75 m
SP|In which sport do England and Australia play for the Ashes?|Cricket|Rugby|Tennis|Golf
SP|How many players does a basketball team have on court?|5|6|7|4
SP|What colour jersey does the leader of the Tour de France wear?|Yellow|Green|Red|White with red dots
SP|Which city hosted the 2016 Summer Olympics?|Rio de Janeiro|London|Tokyo|Beijing
SP|Which country has won the most FIFA men's World Cups?|Brazil|Germany|Italy|Argentina
SP|Who won the 2022 FIFA World Cup in Qatar?|Argentina|France|Brazil|Croatia
SP|Which tennis tournament is played on grass in London?|Wimbledon|Roland Garros|The US Open|The Australian Open
SP|How many squares are there on a chessboard?|64|81|100|49
SP|Which chess piece can only move diagonally?|The bishop|The rook|The knight|The king
SP|In which sport do you hit a shuttlecock?|Badminton|Squash|Table tennis|Tennis
SP|How many players does an indoor volleyball team have on court?|6|5|7|9
SP|Which country is sprinter Usain Bolt from?|Jamaica|USA|Trinidad and Tobago|Bahamas
SP|Michael Phelps won a record number of Olympic medals in which sport?|Swimming|Athletics|Cycling|Gymnastics
SP|Which sport's top prize is the Stanley Cup?|Ice hockey|Baseball|American football|Basketball
SP|How many dots are there on a normal six-sided die altogether?|21|18|24|20
SP|In rugby union, how many points is a penalty goal worth?|3|2|5|1
SP|In rugby union, how many points is a conversion worth?|2|3|1|5
SP|What is the highest possible break in snooker (normally)?|147|155|180|100
SP|In ten-pin bowling, what are three strikes in a row called?|A turkey|A hat-trick|A triple|A chicken
SP|In soccer, what is a hat-trick?|Three goals by one player in a game|Three yellow cards|Three own goals|A goal from a corner
SP|What is the nickname of South Africa's national cricket team?|The Proteas|The Boks|The Blitzboks|Amabokoboko
SP|The Blitzboks play which sport?|Rugby sevens|Cricket|Netball|Hockey
SP|What is the nickname of South Africa's women's national soccer team?|Banyana Banyana|Bafana Bafana|Amajita|The Spar Proteas
SP|Which South African swimmer won Olympic gold in the 100 m breaststroke in 2012?|Cameron van der Burgh|Chad le Clos|Roland Schoeman|Ryk Neethling
SP|Chad le Clos famously beat Michael Phelps to Olympic gold in 2012 in which race?|200 m butterfly|100 m freestyle|400 m medley|200 m backstroke
SP|Which South African golfer, "the Black Knight", became the first non-American to win the Masters in 1961?|Gary Player|Ernie Els|Bobby Locke|Trevor Immelman
SP|Which South African won the women's 800 m at the 2016 Rio Olympics?|Caster Semenya|Zola Budd|Elana Meyer|Hestrie Cloete
SP|Which South African soccer club is nicknamed "Amakhosi"?|Kaizer Chiefs|Orlando Pirates|Mamelodi Sundowns|SuperSport United
SP|Which club is known as "the Buccaneers"?|Orlando Pirates|Kaizer Chiefs|Mamelodi Sundowns|AmaZulu
SP|Which South African batter was nicknamed "Mr 360"?|AB de Villiers|Jacques Kallis|Graeme Smith|Hashim Amla
SP|Who scored the famous first goal of the 2010 World Cup, for South Africa against Mexico?|Siphiwe Tshabalala|Benni McCarthy|Steven Pienaar|Katlego Mphela
SP|The Two Oceans Marathon is run in which city?|Cape Town|Durban|Gqeberha|Johannesburg
SP|Who captained the Springboks to their 1995 Rugby World Cup win?|Francois Pienaar|Joost van der Westhuizen|Naas Botha|John Smit
SP|Who captained the Springboks to their 2007 Rugby World Cup win?|John Smit|Victor Matfield|Jean de Villiers|Bryan Habana
SP|Which team did the Springboks beat in the 2019 Rugby World Cup final?|England|New Zealand|Wales|France
SP|Which team did the Springboks beat in the 2023 Rugby World Cup final?|New Zealand|England|France|Ireland
SP|How many cards are in a standard pack, without jokers?|52|54|48|56
SP|In poker, which hand beats a full house?|Four of a kind|A flush|A straight|Three of a kind
SP|In which card game do you try to get as close to 21 as possible?|Blackjack|Rummy|Snap|Crazy Eights
SP|How many points is the bullseye (the inner red centre) worth in darts?|50|25|100|60
SP|Judo comes from which country?|Japan|China|Korea|Thailand
SP|In which sport is the Masters tournament at Augusta played?|Golf|Tennis|Snooker|Darts
SP|How long is a normal soccer match, not counting extra time?|90 minutes|80 minutes|100 minutes|60 minutes
SP|How long is a rugby union match?|80 minutes|90 minutes|70 minutes|60 minutes
SP|Paella is a famous rice dish from which country?|Spain|Mexico|Italy|Portugal
SP|What is tofu made from?|Soya beans|Rice|Chickpeas|Wheat
SP|Which pasta is shaped like little bow ties?|Farfalle|Penne|Fusilli|Rigatoni
SP|Which spice gives most curries their yellow colour?|Turmeric|Paprika|Cumin|Cinnamon
SP|Tzatziki, the Greek dip, is made mainly from what?|Yoghurt and cucumber|Mayonnaise and garlic|Cream cheese and chives|Avocado and lime
SP|What is the hobby of collecting stamps called?|Philately|Numismatics|Origami|Topiary
SP|Origami is the Japanese art of folding what?|Paper|Cloth|Metal|Leaves
SP|What are the two basic stitches in knitting?|Knit and purl|Chain and slip|Back and running|Cross and blanket
SP|Which board game is called "checkers" in America?|Draughts|Backgammon|Ludo|Chess
SP|Which team sport is played on horseback with long mallets?|Polo|Croquet|Lacrosse|Hurling
SP|Which British driver has won seven Formula 1 world titles, a record shared with Michael Schumacher?|Lewis Hamilton|Jenson Button|Nigel Mansell|Damon Hill
SP|In which athletics event would you see a "Fosbury flop"?|High jump|Pole vault|Long jump|Triple jump
SP|Which sport is often called "the beautiful game"?|Soccer|Cricket|Rugby|Golf
SP|In which sport would you find a scrum, a lineout and a maul?|Rugby|Soccer|Hockey|Water polo
SP|In cricket, how many runs do you score when the ball crosses the boundary without bouncing?|6|4|5|8
SP|What is the score called in tennis when both players are on 40?|Deuce|Love|Advantage|Tie-break
SP|The Bulls, Stormers, Sharks and Lions are rugby teams from which country?|South Africa|New Zealand|Australia|Argentina
SP|In the card game rummy, what is a set of three or more cards in a row of the same suit called?|A run|A book|A trick|A flush
MZ|What is a Cape Malay koesister?|A spiced, coconut-coated doughnut|A fish curry|A rice pudding|A sweet potato bake
SH|Who painted "The Starry Night"?|Vincent van Gogh|Claude Monet|Pablo Picasso|Salvador Dalí
SH|Which Spanish artist helped invent Cubism?|Pablo Picasso|Salvador Dalí|Joan Miró|Francisco Goya
SH|Who wrote "Pride and Prejudice"?|Jane Austen|Charlotte Brontë|Emily Brontë|George Eliot
SH|Who wrote "Oliver Twist"?|Charles Dickens|Mark Twain|Thomas Hardy|Lewis Carroll
SH|Which author created the detective Sherlock Holmes?|Arthur Conan Doyle|Agatha Christie|Edgar Allan Poe|Charles Dickens
SH|What is the name of Agatha Christie's famous Belgian detective?|Hercule Poirot|Miss Marple|Inspector Morse|Inspector Clouseau
SH|Which author of "The Hobbit" was born in Bloemfontein?|J.R.R. Tolkien|C.S. Lewis|Roald Dahl|Rudyard Kipling
SH|Who wrote "Charlie and the Chocolate Factory"?|Roald Dahl|Enid Blyton|Dr. Seuss|Lewis Carroll
SH|Who wrote "Cry, the Beloved Country"?|Alan Paton|J.M. Coetzee|Nadine Gordimer|André Brink
SH|Which South African writer won the Nobel Prize in Literature in 2003?|J.M. Coetzee|Nadine Gordimer|Alan Paton|Zakes Mda
SH|Which South African writer won the Nobel Prize in Literature in 1991?|Nadine Gordimer|J.M. Coetzee|Athol Fugard|Breyten Breytenbach
SH|What is the title of Trevor Noah's memoir about growing up in South Africa?|Born a Crime|Born Free|Long Walk Home|Coconut
SH|Which band recorded "Bohemian Rhapsody"?|Queen|The Beatles|The Rolling Stones|Led Zeppelin
SH|Who recorded the hit album "Thriller"?|Michael Jackson|Prince|Elvis Presley|Stevie Wonder
SH|Who is known as "the King of Rock and Roll"?|Elvis Presley|Chuck Berry|Little Richard|Johnny Cash
SH|Which Swedish group sang "Dancing Queen"?|ABBA|Roxette|Ace of Base|Europe
SH|Which instrument is plucked, stands taller than the player and usually has 47 strings?|The harp|The cello|The double bass|The lute
SH|Which composer kept writing music after going deaf, including his Ninth Symphony?|Ludwig van Beethoven|Wolfgang Amadeus Mozart|Johann Sebastian Bach|Frédéric Chopin
SH|Who composed the opera "The Magic Flute"?|Wolfgang Amadeus Mozart|Ludwig van Beethoven|Giuseppe Verdi|Richard Wagner
SH|Which South African sang the famous opening chant of "The Lion King" (1994)?|Lebo M|Johnny Clegg|Hugh Masekela|Vusi Mahlasela
SH|Ladysmith Black Mambazo sang on which famous Paul Simon album?|Graceland|Bridge over Troubled Water|Rhythm of the Saints|Bookends
SH|Which musician, who wrote "Asimbonanga", was known as "the White Zulu"?|Johnny Clegg|David Kramer|Steve Hofmeyr|Laurika Rauch
SH|Which trumpeter had a number-one US hit with "Grazing in the Grass" in 1968?|Hugh Masekela|Jonas Gwangwa|Abdullah Ibrahim|Louis Armstrong
SH|Which singer, "the Madonna of the Townships", sang "Weekend Special"?|Brenda Fassie|Yvonne Chaka Chaka|Lebo Mathosa|Rebecca Malope
SH|Which singer is famous for the hit "Umqombothi"?|Yvonne Chaka Chaka|Brenda Fassie|Miriam Makeba|Thandiswa Mazwai
SH|Which South African-born actress won an Oscar for the film "Monster" (2003)?|Charlize Theron|Nicole Kidman|Embeth Davidtz|Halle Berry
SH|The sci-fi film "District 9" (2009) is set in which city?|Johannesburg|Cape Town|Durban|Pretoria
SH|Which South African film won the Oscar for best foreign-language film in 2006?|Tsotsi|Yesterday|Sarafina!|Skoonheid
SH|Who played Nelson Mandela in the film "Invictus" (2009)?|Morgan Freeman|Denzel Washington|Idris Elba|Sidney Poitier
SH|In "Finding Nemo", what kind of fish is Nemo?|A clownfish|A blue tang|An angelfish|A goldfish
SH|What is the name of the snowman in "Frozen"?|Olaf|Sven|Kristoff|Hans
SH|Which school of magic does Harry Potter go to?|Hogwarts|Durmstrang|Beauxbatons|Nevermore
SH|Who wrote the Harry Potter books?|J.K. Rowling|Roald Dahl|Suzanne Collins|Philip Pullman
SH|In "Star Wars", who turns out to be Luke Skywalker's father?|Darth Vader|Obi-Wan Kenobi|Yoda|Han Solo
SH|Which superhero is known as "the Dark Knight"?|Batman|Superman|Spider-Man|Iron Man
SH|Which superhero is the king of Wakanda?|Black Panther|Iron Man|Thor|Captain America
SH|Who played Jack in the 1997 film "Titanic"?|Leonardo DiCaprio|Brad Pitt|Tom Cruise|Matt Damon
SH|What is James Bond's code number?|007|001|700|070
SH|Who painted the ceiling of the Sistine Chapel?|Michelangelo|Raphael|Leonardo da Vinci|Botticelli
SH|Which painter made "The Scream"?|Edvard Munch|Vincent van Gogh|Gustav Klimt|Salvador Dalí
SH|In which city is the Louvre museum?|Paris|Rome|London|Madrid
SH|How many lines does a sonnet have?|14|10|12|16
SH|Whose nose grew longer every time he told a lie?|Pinocchio|Peter Pan|Aladdin|Gepetto
SH|In "The Wizard of Oz", what colour is the brick road?|Yellow|Red|Gold|Green
SH|Who wrote "Alice's Adventures in Wonderland"?|Lewis Carroll|Hans Christian Andersen|Beatrix Potter|A.A. Milne
SH|In "The Lion King", what does "Hakuna Matata" mean?|No worries|Long live the king|Welcome home|Be brave
SH|What is the highest female singing voice?|Soprano|Alto|Mezzo-soprano|Tenor
SH|Which singer had hits with "Hello" and "Rolling in the Deep"?|Adele|Beyoncé|Rihanna|Taylor Swift
SH|Whose record-breaking 2023–24 concert tour was called "The Eras Tour"?|Taylor Swift|Beyoncé|Adele|Ed Sheeran
SH|What is South Africa's own version of Sesame Street called?|Takalani Sesame|Kideo|Zama Zama|Ubuntu Street
SH|Which satirist created the character Evita Bezuidenhout?|Pieter-Dirk Uys|Marc Lottering|Leon Schuster|Casper de Vries
SH|Leon Schuster is best known for which kind of films?|Hidden-camera comedies|Horror films|Nature documentaries|Musicals
SH|Who wrote the novel "Things Fall Apart"?|Chinua Achebe|Wole Soyinka|Ngũgĩ wa Thiong'o|Ben Okri
SH|In which story must a ring be thrown into the fires of Mount Doom?|The Lord of the Rings|Harry Potter|The Chronicles of Narnia|The Hunger Games
SH|What kind of animal is Dumbo?|An elephant|A mouse|A donkey|A hippo
SH|How many dwarfs live with Snow White?|7|5|6|8
SH|What is Spider-Man's real name?|Peter Parker|Bruce Wayne|Clark Kent|Tony Stark
SH|Which Dutch artist painted "Girl with a Pearl Earring"?|Johannes Vermeer|Rembrandt|Vincent van Gogh|Peter Paul Rubens
SH|Which Afrikaans singer had a huge hit with "De la Rey" in 2006?|Bok van Blerk|Steve Hofmeyr|Kurt Darren|Karen Zoid
SH|What does a conductor hold to lead an orchestra?|A baton|A bow|A wand|A cane
SH|Which instrument is Abdullah Ibrahim (Dollar Brand) famous for?|Piano|Saxophone|Trumpet|Drums
SH|Which rapper's real name is Nsikayesizwe Ngcobo?|Nasty C|Cassper Nyovest|AKA|Kwesta
SH|Which famous musical tells the story of the 1976 Soweto uprising through song?|Sarafina!|Umoja|Kat and the Kings|Ipi Tombi
SH|What do you call a film's music written specially for it?|The score|The script|The trailer|The credits
SH|Which cartoon family lives in Springfield?|The Simpsons|The Flintstones|The Griffins|The Jetsons
SH|What kind of creature is Shrek's friend Donkey's wife?|A dragon|A horse|A cat|An ogre
PL|What is the capital of Germany?|Berlin|Munich|Frankfurt|Hamburg
PL|What is the capital of Egypt?|Cairo|Alexandria|Giza|Luxor
PL|What is the capital of Nigeria?|Abuja|Lagos|Kano|Ibadan
PL|What is the capital of Zimbabwe?|Harare|Bulawayo|Lusaka|Gaborone
PL|What is the capital of Zambia?|Lusaka|Ndola|Lilongwe|Harare
PL|What is the capital of Brazil?|Brasília|Rio de Janeiro|São Paulo|Salvador
PL|What is the capital of New Zealand?|Wellington|Auckland|Christchurch|Queenstown
PL|What is the capital of Spain?|Madrid|Barcelona|Seville|Lisbon
PL|What is the capital of Lesotho?|Maseru|Mbabane|Mafeteng|Leribe
PL|Which country has had the most people since 2023?|India|China|USA|Indonesia
PL|What is the smallest country in the world?|Vatican City|Monaco|San Marino|Malta
PL|Mount Everest lies on the border between Nepal and which country?|China|India|Bhutan|Pakistan
PL|In which country is the city of Marrakesh?|Morocco|Egypt|Tunisia|Algeria
PL|Which river flows through London?|The Thames|The Seine|The Rhine|The Danube
PL|Which river flows through Paris?|The Seine|The Thames|The Loire|The Rhône
PL|Which Italian city is famous for its canals and gondolas?|Venice|Florence|Milan|Naples
PL|In which country is the Taj Mahal?|India|Pakistan|Iran|Bangladesh
PL|In which city is the Colosseum?|Rome|Athens|Istanbul|Naples
PL|What is the largest island in the world that is not a continent?|Greenland|Madagascar|Borneo|New Guinea
PL|Which big island lies off the coast of Mozambique?|Madagascar|Mauritius|Zanzibar|Réunion
PL|What is the largest lake in Africa?|Lake Victoria|Lake Tanganyika|Lake Malawi|Lake Chad
PL|Which desert covers most of Botswana?|The Kalahari|The Namib|The Sahara|The Karoo
PL|In which country is the Fish River Canyon?|Namibia|South Africa|Botswana|Angola
PL|What is the capital of Argentina?|Buenos Aires|Santiago|Lima|Montevideo
PL|Which city is nicknamed "the Big Apple"?|New York|Chicago|Los Angeles|Boston
PL|Which country's money is the yen?|Japan|China|South Korea|Thailand
PL|Which mountain range runs down the west side of South America?|The Andes|The Rockies|The Alps|The Himalayas
PL|Which country, partly in Europe and partly in Asia, has Istanbul as its biggest city?|Turkey|Greece|Iran|Bulgaria
PL|Which narrow strait separates Spain from Morocco?|The Strait of Gibraltar|The Bosporus|The Strait of Hormuz|The Bering Strait
PL|In which country is Mount Kilimanjaro?|Tanzania|Kenya|Uganda|Ethiopia
PL|Which sea lies between Europe and North Africa?|The Mediterranean|The Red Sea|The Black Sea|The Caspian Sea
PL|In which country is the Okavango Delta?|Botswana|Zambia|Namibia|Angola
PL|Which country is famous for fjords?|Norway|Ireland|Portugal|Hungary
PL|In which city is the Eiffel Tower?|Paris|Brussels|Lyon|Geneva
PL|Which country has the most kangaroos?|Australia|New Zealand|South Africa|Argentina
PL|Which canal links the Mediterranean Sea and the Red Sea?|The Suez Canal|The Panama Canal|The Corinth Canal|The Kiel Canal
PL|Which river flows through Cairo?|The Nile|The Niger|The Congo|The Zambezi
PL|Which island nation in the Indian Ocean has Port Louis as its capital?|Mauritius|Seychelles|Madagascar|Comoros
PL|What is the capital of Ghana?|Accra|Kumasi|Lagos|Dakar
PL|What is the capital of Malawi?|Lilongwe|Blantyre|Zomba|Lusaka
MZ|In South African slang, what does "eish" usually show?|Surprise or frustration|Great happiness|Hunger|Agreement
MZ|What is a "bakkie"?|A pickup truck|A small bowl|A cooler box|A minibus taxi
MZ|If a South African says they'll do it "just now", when will it happen?|Sometime later – maybe|Immediately|Never|It already happened
MZ|What does "now now" usually mean in South Africa?|Very soon|Right this second|Never|Next week
MZ|What is boerewors?|A spiced coiled sausage|A sweet bread|A fizzy drink|A bean stew
MZ|What is vetkoek?|Deep-fried dough bread|A meat pie|A sweet drink|A milk pudding
MZ|What was Nelson Mandela's favourite dish, umngqusho?|Samp and beans|Tripe|Pumpkin stew|Steamed bread
MZ|"Amagwinya" is another name for what?|Vetkoek|Boerewors|Pap|Biltong
MZ|What is mageu (amahewu)?|A drink made from fermented maize porridge|A sorghum beer|A herbal tea|A bean soup
MZ|What is potjiekos?|A stew slow-cooked in a three-legged pot|A cold salad|A fried fish dish|A rusk
MZ|What is a sosatie?|Meat on a skewer|A pastry|A soup|A salad
MZ|Who composed the first verse of "Nkosi Sikelel' iAfrika" in 1897?|Enoch Sontonga|Solomon Linda|Reuben Caluza|John Knox Bokwe
MZ|How many languages are sung in South Africa's national anthem?|5|3|4|11
MZ|How many colours are there on the South African flag?|6|4|5|7
MZ|What is South Africa's national bird?|The blue crane|The African fish eagle|The secretary bird|The ostrich
MZ|What is South Africa's national tree?|The real yellowwood|The baobab|The jacaranda|The marula
MZ|What is South Africa's national fish?|The galjoen|The snoek|The yellowtail|The kingklip
MZ|The motto on South Africa's coat of arms is in which language?|ǀXam, a Khoisan language|Latin|isiZulu|Afrikaans
MZ|Which city is known as "the Friendly City" and "the Windy City"?|Gqeberha|East London|Durban|Bloemfontein
MZ|What is the cloud that pours over the top of Table Mountain called?|The tablecloth|The blanket|The hat|The duvet
MZ|What is the "Cape Doctor"?|A strong south-easterly wind|A herbal remedy|A seabird|A fishing boat
MZ|What does the name "Mpumalanga" mean?|Where the sun rises|Land of gold|Mountain of mist|Green valley
MZ|What does "Gauteng" mean in Sesotho?|Place of gold|Place of the rising sun|Big city|Land of plenty
MZ|The Kruger National Park is named after which president?|Paul Kruger|Jan Smuts|Louis Botha|M.T. Steyn
MZ|What is a spaza shop?|A small shop run from home|A car wash|A taxi rank|A night club
MZ|What is a stoep?|A veranda|A kitchen|A garden shed|A carport
MZ|What does "howzit" mean?|Hello, how are you?|Goodbye|Thank you|Sorry
MZ|When a South African says "ag shame", what do they usually mean?|That's sad – or that's so cute|I'm angry|I'm proud|Hurry up
MZ|Who became the first African in space, in 2002?|Mark Shuttleworth|Elon Musk|Sibusiso Vilane|Mike Horn
MZ|In which city was Elon Musk born?|Pretoria|Cape Town|Durban|Johannesburg
MZ|What is the isiZulu name for the Drakensberg mountains?|uKhahlamba|Magaliesberg|Amatola|Lebombo
MZ|Which peak stands between Table Mountain and Signal Hill?|Lion's Head|Devil's Peak|Constantiaberg|Kogelberg
MZ|What does "ubuntu" mean?|"I am because we are" – caring for others|Freedom|Rainbow nation|Strength
MZ|What is malva pudding?|A sweet, spongy baked pudding with a creamy sauce|A savoury mince pie|A maize porridge|A jelly dessert
MZ|What are rusks usually dunked in?|Coffee or tea|Soup|Gravy|Custard
MZ|What is a "jol"?|A party or good time|A job interview|A traffic jam|A bad mood
MZ|What do South Africans call a minibus taxi stop with many taxis?|A taxi rank|A taxi bay|A kombi station|A bus port
MZ|What is "lekgotla" or "indaba"?|A meeting to discuss things|A kind of dance|A wedding feast|A farm
MZ|What is chakalaka most often served with?|Pap and braaied meat|Ice cream|Cereal|Sushi
MZ|What is a "kombi"?|A minibus|A cooking pot|A sports car|A tractor
MZ|What is the name of the famous ostrich-farming town in the Klein Karoo?|Oudtshoorn|Ladysmith|Worcester|Ceres
MZ|What is "mielie" another word for?|Maize (corn)|Pumpkin|Beans|Wheat
MZ|Which South African invented the "Kreepy Krauly" pool cleaner in 1974?|Ferdinand Chauvier|Allan Cormack|Mark Shuttleworth|Max Theiler
MZ|Which kind of mountain is Table Mountain mostly made of on top?|Sandstone|Granite|Limestone|Basalt
MZ|Which famous Cape winelands town is the second-oldest town in South Africa?|Stellenbosch|Paarl|Franschhoek|Robertson
MZ|What is a "dop"?|A drink|A dog|A doughnut|A haircut
MZ|In South African slang, what does "sharp" usually mean?|OK, all good – or goodbye|Be careful|That hurts|You are clever
MZ|What is a "lappie"?|A cloth for wiping|A small dog|A lap blanket|A sandwich
MZ|What are "takkies"?|Sneakers|Sweets|Socks|Hats
MZ|What is the South African word for a barbecue?|Braai|Potjie|Stoep|Bakkie`;
export const Q={PL:[],SH:[],HI:[],SN:[],SP:[],MZ:[]};
RAW.split('\n').forEach(l=>{ const p=l.split('|'); if(p.length===6&&Q[p[0]]) Q[p[0]].push(p.slice(1)); });
