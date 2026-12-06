// Party-mode prompt bank. Lives on the server only, so players cannot read answers from the page.
// Each answer: [display name, tier 0-5, aliases]. Tiers are hand-assigned placeholders.

export const TIERS = [
  { n: "Milk", e: "🥛", p: 10 },
  { n: "Bread", e: "🍞", p: 25 },
  { n: "Fish", e: "🐟", p: 45 },
  { n: "Honey", e: "🍯", p: 65 },
  { n: "Solid Food", e: "🍖", p: 85 },
  { n: "Hidden Manna", e: "✨", p: 100 },
];

export const PROMPTS = [
  { q: "Name one of the twelve disciples.", ref: "Matthew 10:2–4", a: [
    ["Peter", 0, ["simon peter", "simon", "cephas"]], ["John", 0, []], ["Judas Iscariot", 0, ["judas"]],
    ["Matthew", 1, ["levi"]], ["James, son of Zebedee", 1, ["james", "james the greater"]], ["Thomas", 1, ["didymus", "doubting thomas"]],
    ["Andrew", 2, []], ["Philip", 2, []],
    ["Bartholomew", 3, ["nathanael", "nathaniel"]],
    ["Simon the Zealot", 4, ["simon zealot", "simon the canaanite", "simon the cananaean"]], ["Thaddaeus", 4, ["thaddeus", "jude", "judas son of james", "lebbaeus"]],
    ["James, son of Alphaeus", 5, ["james the less", "james the lesser", "james the younger"]]] },
  { q: "Name a book of the New Testament.", ref: "27 books", a: [
    ["Matthew", 0, []], ["Mark", 0, []], ["Luke", 0, []], ["John", 0, []], ["Acts", 0, ["acts of the apostles"]], ["Romans", 0, []], ["Revelation", 0, ["revelations", "apocalypse"]],
    ["1 Corinthians", 1, []], ["2 Corinthians", 1, []], ["Galatians", 1, []], ["Ephesians", 1, []], ["Hebrews", 1, []], ["James", 1, []],
    ["Philippians", 2, []], ["Colossians", 2, []], ["1 Thessalonians", 2, []], ["1 Timothy", 2, []], ["1 Peter", 2, []], ["1 John", 2, []],
    ["2 Thessalonians", 3, []], ["2 Timothy", 3, []], ["Titus", 3, []], ["2 Peter", 3, []], ["Jude", 3, []],
    ["Philemon", 4, []], ["2 John", 4, []],
    ["3 John", 5, []]] },
  { q: "Name a book of the Old Testament.", ref: "39 books", a: [
    ["Genesis", 0, []], ["Exodus", 0, []], ["Psalms", 0, ["psalm"]], ["Proverbs", 0, []],
    ["Isaiah", 1, []], ["Daniel", 1, []], ["Job", 1, []], ["Ruth", 1, []], ["Esther", 1, []], ["Jonah", 1, []], ["Joshua", 1, []], ["Judges", 1, []],
    ["Leviticus", 2, []], ["Numbers", 2, []], ["Deuteronomy", 2, []], ["1 Samuel", 2, []], ["2 Samuel", 2, []], ["1 Kings", 2, []], ["2 Kings", 2, []],
    ["Jeremiah", 2, []], ["Ezekiel", 2, []], ["Ecclesiastes", 2, []],
    ["1 Chronicles", 3, []], ["2 Chronicles", 3, []], ["Ezra", 3, []], ["Nehemiah", 3, []], ["Song of Solomon", 3, ["song of songs", "canticles", "song of song"]],
    ["Lamentations", 3, []], ["Hosea", 3, []], ["Joel", 3, []], ["Amos", 3, []], ["Micah", 3, []], ["Malachi", 3, []], ["Zechariah", 3, []],
    ["Habakkuk", 4, ["habakuk", "habbakuk"]], ["Zephaniah", 4, []], ["Haggai", 4, []], ["Obadiah", 4, []],
    ["Nahum", 5, []]] },
  { q: "Name one of the ten plagues of Egypt.", ref: "Exodus 7–12", a: [
    ["Frogs", 0, ["frog"]], ["Locusts", 0, ["locust"]],
    ["Water turned to blood", 1, ["blood", "water to blood", "water into blood", "nile to blood", "river of blood", "river to blood"]],
    ["Death of the firstborn", 1, ["firstborn", "first born", "death of firstborn", "death of the first born", "death of first born", "killing of the firstborn"]],
    ["Darkness", 2, ["dark", "three days of darkness"]], ["Hail", 2, ["hailstorm", "hail and fire", "fire and hail", "thunder and hail"]],
    ["Boils", 3, ["boil", "sores", "boils and sores"]], ["Flies", 3, ["fly", "swarms of flies", "swarm of flies"]],
    ["Gnats", 4, ["gnat", "lice"]],
    ["Pestilence on livestock", 5, ["livestock", "pestilence", "death of livestock", "diseased livestock", "livestock disease", "murrain", "cattle", "death of cattle"]]] },
  { q: "Name one of the twelve sons of Jacob.", ref: "Genesis 35:23–26", a: [
    ["Joseph", 0, []], ["Benjamin", 0, []], ["Judah", 1, []], ["Levi", 1, []], ["Reuben", 2, ["ruben"]], ["Simeon", 2, []],
    ["Dan", 3, []], ["Gad", 3, []], ["Asher", 3, []], ["Naphtali", 4, []], ["Zebulun", 4, ["zebulon"]], ["Issachar", 5, []]] },
  { q: "Name a fruit of the Spirit.", ref: "Galatians 5:22–23", a: [
    ["Love", 0, []], ["Joy", 0, []], ["Peace", 0, []], ["Patience", 1, ["longsuffering", "long suffering", "forbearance"]], ["Kindness", 1, []],
    ["Goodness", 2, []], ["Faithfulness", 3, ["faith"]], ["Gentleness", 4, ["meekness"]], ["Self-control", 5, ["selfcontrol", "temperance"]]] },
  { q: "Name a judge from the book of Judges.", ref: "Judges 3–16", a: [
    ["Samson", 0, ["sampson"]], ["Gideon", 1, ["jerubbaal"]], ["Deborah", 1, ["debra"]], ["Ehud", 2, []], ["Jephthah", 2, ["jephtha"]],
    ["Othniel", 3, []], ["Shamgar", 3, []], ["Tola", 4, []], ["Jair", 4, []], ["Elon", 4, []], ["Abdon", 4, []], ["Ibzan", 5, []]] },
  { q: "Name one of the seven churches of Revelation.", ref: "Revelation 2–3", a: [
    ["Ephesus", 0, []], ["Laodicea", 1, []], ["Philadelphia", 1, []], ["Smyrna", 2, []], ["Sardis", 3, []],
    ["Pergamum", 4, ["pergamos", "pergamon"]], ["Thyatira", 5, []]] },
  { q: "Name a king of Israel or Judah.", ref: "1 Samuel – 2 Kings", a: [
    ["David", 0, []], ["Solomon", 0, []], ["Saul", 0, []],
    ["Ahab", 1, []], ["Hezekiah", 1, []], ["Josiah", 1, []],
    ["Rehoboam", 2, []], ["Jeroboam", 2, []], ["Jehoshaphat", 2, []],
    ["Uzziah", 3, ["azariah"]], ["Jehu", 3, []], ["Manasseh", 3, []], ["Asa", 3, []], ["Zedekiah", 3, []],
    ["Ahaz", 4, []], ["Jotham", 4, []], ["Joash", 4, ["jehoash"]], ["Omri", 4, []], ["Hoshea", 4, []], ["Amaziah", 4, []], ["Jehoiakim", 4, []],
    ["Jehoiachin", 4, ["jeconiah", "coniah"]], ["Abijah", 4, ["abijam"]], ["Jehoram", 4, ["joram"]], ["Ahaziah", 4, []], ["Amon", 4, []],
    ["Jehoahaz", 4, []], ["Nadab", 4, []], ["Baasha", 4, []], ["Elah", 4, []], ["Zimri", 4, []], ["Menahem", 4, []], ["Pekah", 4, []],
    ["Shallum", 4, []], ["Zechariah", 4, []], ["Ish-bosheth", 4, ["ishbosheth", "ishbaal"]],
    ["Pekahiah", 5, []]] },
  { q: "Name one of the twelve minor prophets.", ref: "Hosea – Malachi", a: [
    ["Jonah", 0, []], ["Hosea", 1, []], ["Amos", 1, []], ["Micah", 1, []], ["Joel", 2, []], ["Malachi", 2, []], ["Zechariah", 2, []],
    ["Habakkuk", 3, ["habakuk", "habbakuk"]], ["Haggai", 3, []], ["Zephaniah", 4, []], ["Obadiah", 4, []], ["Nahum", 5, []]] },
];
