/**
 * AVAHAN Sports Committee - Official VCET Data Store
 * Vidyavardhini's College of Engineering & Technology (VCET), Vasai
 * Slogan: #MORE THAN A GAME
 */

const AVAHAN_DEPARTMENTS = [
    "EXTC",
    "VLSI",
    "CIVIL",
    "MECHANICAL",
    "IT",
    "AIDS",
    "CSE-DS",
    "COMPS",
    "ASH"
];

/* How many intra-college teams one department may enter in each sport */
const DEPT_TEAM_LIMIT = { default: 3, ASH: 4 };

/* Department team colours. Each department plays as a team with its own kit. */
const DEPT_INFO = {
    'EXTC':       { name: 'Electronics and Telecom',       color: '#d7263d', text: '#ffffff' },
    'VLSI':       { name: 'VLSI Design',                   color: '#6a3fb5', text: '#ffffff' },
    'CIVIL':      { name: 'Civil Engineering',             color: '#f26a1b', text: '#ffffff' },
    'MECHANICAL': { name: 'Mechanical Engineering',        color: '#3d4654', text: '#ffffff' },
    'IT':         { name: 'Information Technology',        color: '#2346c8', text: '#ffffff' },
    'AIDS':       { name: 'AI and Data Science',           color: '#0f9b8e', text: '#ffffff' },
    'CSE-DS':     { name: 'Computer Science, Data Science', color: '#1f9e5a', text: '#ffffff' },
    'COMPS':      { name: 'Computer Engineering',          color: '#ffc82c', text: '#16130e' },
    'ASH':        { name: 'Applied Sciences and Humanities', color: '#d6336c', text: '#ffffff' }
};
const DEPT_SHORT = { 'MECHANICAL': 'MECH' };

/* Court diagrams, one per sport, in bold poster colours. Drawn in code so
   every card shows the real playing surface. */
const COURT_ART = (() => {
    const draw = (bg, inner, opts = {}) => {
        const stroke = opts.stroke || '#ffffff';
        const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 450" preserveAspectRatio="xMidYMid slice"><rect width="800" height="450" fill="${bg}"/><g fill="none" stroke="#000" stroke-opacity="0.07" stroke-width="40">${[0,1,2,3,4,5,6].map(i => `<line x1="${i*128+20}" y1="0" x2="${i*128+20}" y2="450"/>`).join('')}</g>${opts.extra || ''}<g fill="none" stroke="${stroke}" stroke-opacity="0.95" stroke-width="5" stroke-linecap="round" stroke-linejoin="round">${inner}</g></svg>`;
        return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
    };
    const lanes = () => {
        let p = '';
        for (let i = 0; i < 6; i++) {
            const r = 56 + i * 28;
            p += `<path d="M800 ${225 - r} H330 A${r} ${r} 0 0 0 330 ${225 + r} H800"/>`;
        }
        return p + '<line x1="650" y1="40" x2="650" y2="410" stroke-dasharray="4 10"/>';
    };
    const chessSquares = () => {
        let s = '';
        for (let r = 0; r < 8; r++) for (let c = 0; c < 8; c++) {
            if ((r + c) % 2) s += `<rect x="${236 + c * 41}" y="${61 + r * 41}" width="41" height="41" fill="#16130e"/>`;
        }
        return s;
    };
    return {
        cricket: draw('#2b9a4f', '<circle cx="400" cy="225" r="360"/><circle cx="400" cy="225" r="180" stroke-dasharray="10 14"/><rect x="250" y="206" width="300" height="38" fill="#d9c58f" fill-opacity="0.55"/><line x1="276" y1="186" x2="276" y2="264"/><line x1="524" y1="186" x2="524" y2="264"/>'),
        football: draw('#127a52', '<rect x="60" y="45" width="680" height="360" rx="40"/><line x1="400" y1="45" x2="400" y2="405"/><circle cx="400" cy="225" r="62"/><rect x="60" y="135" width="100" height="180"/><rect x="640" y="135" width="100" height="180"/>'),
        kabaddi: draw('#f26a1b', '<rect x="110" y="70" width="580" height="310"/><line x1="400" y1="70" x2="400" y2="380" stroke-width="8"/><line x1="296" y1="70" x2="296" y2="380"/><line x1="504" y1="70" x2="504" y2="380"/><line x1="254" y1="70" x2="254" y2="380" stroke-dasharray="12 10"/><line x1="546" y1="70" x2="546" y2="380" stroke-dasharray="12 10"/><line x1="110" y1="100" x2="690" y2="100"/><line x1="110" y1="350" x2="690" y2="350"/>'),
        volleyball: draw('#2346c8', '<rect x="130" y="80" width="540" height="290"/><line x1="400" y1="55" x2="400" y2="395" stroke-width="9" stroke="#ffc82c"/><line x1="310" y1="80" x2="310" y2="370"/><line x1="490" y1="80" x2="490" y2="370"/>'),
        badminton: draw('#6a3fb5', '<rect x="110" y="90" width="580" height="270"/><line x1="110" y1="110" x2="690" y2="110"/><line x1="110" y1="340" x2="690" y2="340"/><line x1="400" y1="70" x2="400" y2="380" stroke-width="8" stroke="#ffc82c"/><line x1="332" y1="90" x2="332" y2="360"/><line x1="468" y1="90" x2="468" y2="360"/><line x1="140" y1="90" x2="140" y2="360"/><line x1="660" y1="90" x2="660" y2="360"/><line x1="110" y1="225" x2="332" y2="225"/><line x1="468" y1="225" x2="690" y2="225"/>'),
        tugofwar: draw('#d7263d', '<line x1="400" y1="60" x2="400" y2="390" stroke-width="7"/><line x1="310" y1="130" x2="310" y2="320"/><line x1="490" y1="130" x2="490" y2="320"/><path d="M30 230 C120 214 210 240 300 226 S470 212 560 230 S700 242 770 222" stroke="#f3d9a4" stroke-width="12"/><rect x="392" y="210" width="16" height="36" fill="#ffc82c" stroke="#16130e" stroke-width="3"/>'),
        athletics: draw('#c8462b', lanes()),
        chess: draw('#ffc82c', '<rect x="236" y="61" width="328" height="328"/>', { stroke: '#16130e', extra: chessSquares() }),
        tabletennis: draw('#1a5fb4', '<rect x="150" y="100" width="500" height="250"/><line x1="150" y1="225" x2="650" y2="225" stroke-width="3"/><line x1="400" y1="75" x2="400" y2="375" stroke-width="9" stroke="#16130e"/>'),
        carrom: draw('#e8b26a', '<rect x="220" y="30" width="390" height="390" rx="8" stroke-width="7"/><rect x="280" y="90" width="270" height="270"/><circle cx="415" cy="225" r="54" stroke="#d7263d"/><circle cx="415" cy="225" r="14" fill="#d7263d" stroke="#d7263d"/><circle cx="244" cy="54" r="16" fill="#16130e"/><circle cx="586" cy="54" r="16" fill="#16130e"/><circle cx="244" cy="396" r="16" fill="#16130e"/><circle cx="586" cy="396" r="16" fill="#16130e"/>', { stroke: '#16130e' }),
        armwrestling: draw('#16130e', '<rect x="190" y="100" width="420" height="250" rx="16"/><line x1="400" y1="100" x2="400" y2="350" stroke-dasharray="8 12"/><circle cx="325" cy="225" r="34" stroke="#ffc82c"/><circle cx="475" cy="225" r="34" stroke="#ffc82c"/><rect x="214" y="186" width="40" height="78" rx="8" stroke="#d7263d"/><rect x="546" y="186" width="40" height="78" rx="8" stroke="#d7263d"/>'),
        hyrox: draw('#16130e', '<rect x="70" y="70" width="660" height="310" rx="10"/><line x1="70" y1="147" x2="730" y2="147" stroke-dasharray="14 12"/><line x1="70" y1="225" x2="730" y2="225" stroke-dasharray="14 12"/><line x1="70" y1="303" x2="730" y2="303" stroke-dasharray="14 12"/><rect x="560" y="96" width="70" height="30" fill="#ffc82c" stroke="#ffc82c"/><rect x="460" y="252" width="70" height="30" fill="#ffc82c" stroke="#ffc82c"/><circle cx="190" cy="186" r="22" stroke="#d7263d"/><circle cx="300" cy="342" r="22" stroke="#d7263d"/>'),
        deadlift: draw('#6a3fb5', '<rect x="150" y="300" width="500" height="40" fill="#3d2470" stroke-width="4"/><line x1="130" y1="225" x2="670" y2="225" stroke-width="9"/><rect x="170" y="150" width="34" height="150" rx="6" fill="#16130e"/><rect x="212" y="165" width="24" height="120" rx="5" fill="#d7263d"/><rect x="596" y="150" width="34" height="150" rx="6" fill="#16130e"/><rect x="564" y="165" width="24" height="120" rx="5" fill="#d7263d"/>'),
        footvolley: draw('#e0a64a', '<rect x="120" y="80" width="560" height="290"/><line x1="400" y1="50" x2="400" y2="400" stroke-width="9" stroke="#16130e"/><circle cx="560" cy="160" r="30" stroke="#ffffff" fill="#ffffff" fill-opacity="0.25"/><path d="M536 148 L584 172 M548 134 L560 186"/>', { extra: '<g fill="#000" fill-opacity="0.06">' + [[90,60],[250,400],[700,410],[620,40],[330,300],[180,220]].map(([x,y]) => `<circle cx="${x}" cy="${y}" r="5"/>`).join('') + '</g>' }),
        pickleball: draw('#1f9e5a', '<rect x="110" y="90" width="580" height="270"/><line x1="400" y1="66" x2="400" y2="384" stroke-width="8" stroke="#ffc82c"/><line x1="330" y1="90" x2="330" y2="360"/><line x1="470" y1="90" x2="470" y2="360"/><line x1="110" y1="225" x2="330" y2="225"/><line x1="470" y1="225" x2="690" y2="225"/><rect x="330" y="90" width="140" height="270" fill="#ffffff" fill-opacity="0.12" stroke="none"/>'),
        ground: draw('#2346c8', '<ellipse cx="400" cy="225" rx="350" ry="180"/><ellipse cx="400" cy="225" rx="305" ry="145"/><ellipse cx="400" cy="225" rx="260" ry="112" stroke="#ffc82c"/><rect x="368" y="182" width="64" height="86" fill="#ffc82c" fill-opacity="0.35"/>')
    };
})();

function artForSport(sport) {
    const scene = typeof sceneForSport === 'function' && sceneForSport(sport);   // sport pictures: js/sport-art.js
    if (scene) return scene;
    const s = String(sport || '').toLowerCase();
    if (s.includes('cricket')) return COURT_ART.cricket;
    if (s.includes('footvolley') || s.includes('foot volley')) return COURT_ART.footvolley;
    if (s.includes('football') || s.includes('soccer') || s.includes('futsal')) return COURT_ART.football;
    if (s.includes('kabaddi')) return COURT_ART.kabaddi;
    if (s.includes('footvolley') || s.includes('foot volley')) return COURT_ART.footvolley;
    if (s.includes('pickle')) return COURT_ART.pickleball;
    if (s.includes('volley') || s.includes('throw')) return COURT_ART.volleyball;
    if (s.includes('badminton')) return COURT_ART.badminton;
    if (s.includes('tug')) return COURT_ART.tugofwar;
    if (s.includes('athlet') || s.includes('relay') || s.includes('track')) return COURT_ART.athletics;
    if (s.includes('chess')) return COURT_ART.chess;
    if (s.includes('table')) return COURT_ART.tabletennis;
    if (s.includes('carrom')) return COURT_ART.carrom;
    if (s.includes('arm')) return COURT_ART.armwrestling;
    if (s.includes('hyrox')) return COURT_ART.hyrox;
    if (s.includes('deadlift') || s.includes('lift')) return COURT_ART.deadlift;
    return COURT_ART.ground;
}

/* Old generated artwork and empty images fall back to the court diagram.
   Real photos and URLs are kept as they are. */
function resolveArt(src, sport) {
    if (!src || String(src).startsWith('data:image/svg+xml')) return artForSport(sport);
    return src;
}

/* Bulletins: the sport's picture, or the stadium when the bulletin isn't about one sport */
function newsArt(src, title, summary) {
    let art = resolveArt(src, title);
    if (art === COURT_ART.ground && summary) art = resolveArt(src, summary);
    return art === COURT_ART.ground ? 'assets/sports/stadium.webp' : art;
}

const SPORTS_ART = {
    cricket: COURT_ART.cricket,
    football: COURT_ART.football,
    kabaddi: COURT_ART.kabaddi,
    volleyball: COURT_ART.volleyball,
    badminton: COURT_ART.badminton,
    tugofwar: COURT_ART.tugofwar,
    athletics: COURT_ART.athletics,
    chess: COURT_ART.chess,
    tabletennis: COURT_ART.tabletennis,
    carrom: COURT_ART.carrom,
    armwrestling: COURT_ART.armwrestling,
    torch: COURT_ART.ground
};

/* Department standings. Every edition starts at 0 for every department.
   The committee enters the medals from the admin screen. Branches are ranked by gold, then silver, then bronze; points are not used. */
function makeEmptyLeaderboard(editions) {
    const board = { editions: editions.slice(), points: {} };
    editions.forEach(y => {
        board.points[y] = {};
        AVAHAN_DEPARTMENTS.forEach(d => { board.points[y][d] = { points: 0, gold: 0, silver: 0, bronze: 0 }; });
    });
    return board;
}

const AVAHAN_DEFAULT_DATA = {
    committee: {
        name: "VCET Sports Committee",
        festName: "AVAHAN 2027",
        slogan: "#MORE THAN A GAME",
        university: "Vidyavardhini's College of Engineering and Technology",
        address: "K.T. Marg, Vasai (W) - 401202",
        dates: "14th Jan to 17th Jan 2027",
        email: "sports.avahan@vcet.edu.in",
        instagram: "https://www.instagram.com/avahan_vcet?exln=Ync0bjRrNHZ3Mm41",
        whatsapp: "https://chat.whatsapp.com/KCJFNR4DXec84xSB6KgYnB",
        youtube: "https://youtube.com/@vcetavahan4508",
        coordinators: [
            { name: "Milind Sonkar", phone: "+91 99230 16679", role: "Sports Secretary" }
        ],
        rulebookPdf: "assets/AVAHAN_2027_Rulebook.pdf"
    },
    ticker: [
        "AVAHAN 2027 runs 14–17 January on the VCET campus",
        "Registrations are open for all 9 departments and for teams from other colleges",
        "Join the AVAHAN WhatsApp community for fixture alerts and slot updates",
        "The 2027 rulebook PDF is on the portal"
    ],
    news: [
        {
            id: "news-1",
            title: "VCET AVAHAN 2027 Official Rulebook and Dates Released",
            category: "Mega Event",
            badge: "Jan 14-17",
            date: "2026-11-04",
            summary: "Vidyavardhini's College of Engineering and Technology (VCET) announces the flagship annual sports fest AVAHAN 2027 scheduled from 14th Jan to 17th Jan.",
            content: "AVAHAN 2027 is back with 17 sports across 4 days of high-octane sporting action. Inter-department bragging rights are up for grabs across all 9 departments: EXTC, VLSI, CIVIL, MECHANICAL, IT, AIDS, CSE-DS, COMPS and ASH. Register your team before slots close.",
            image: SPORTS_ART.torch,
            author: "Milind Sonkar",
            likes: 248
        },
        {
            id: "news-2",
            title: "Inter-Department Box & Overarm Cricket Trophy Details Unveiled",
            category: "Tournament Alert",
            badge: "Registrations Open",
            date: "2026-11-03",
            summary: "Box Cricket (8+2 players) and Overarm Cricket (11+3 players) format announced. White ball knockout rounds with 4 overs per match (2,1,1).",
            content: "Event Heads Yash Patil and Sanskar Gharat (+91 89994 03757) have announced that teams must report to the ground 30 minutes prior to match time. Girls Cricket format will feature 6+3 players across 3 overs.",
            image: SPORTS_ART.cricket,
            author: "Cricket Event Desk",
            likes: 185
        },
        {
            id: "news-3",
            title: "Rink Football & Kabaddi on Pro Mat: Slots Open for Branch Squads",
            category: "Tournament Alert",
            badge: "High Octane",
            date: "2026-11-02",
            summary: "Kabaddi will be played on professional mats (7+5 players). Rink Football features 5 players on pitch + 3 substitutes with sudden-death tiebreakers.",
            content: "College ID cards and shoes are mandatory for all participants. Event heads Prasath Jagannathan & Mayank Patil (Boys Kabaddi), Shruti & Shravanee Pawar (Girls Kabaddi) and Khushtar & Vansh (Rink Football) confirm tight schedules with rolling substitutions.",
            image: SPORTS_ART.football,
            author: "Football & Kabaddi Heads",
            likes: 192
        },
        {
            id: "news-4",
            title: "COMPS & IT Take Top Honors in Intra-College Autumn Pre-Season Clash",
            category: "College Victory",
            badge: "Pre-Season",
            date: "2026-10-28",
            summary: "COMPS lifted the Pre-Season Table Tennis cup while AIDS and MECHANICAL battled in a memorable Volleyball nail-biter.",
            content: "With the main AVAHAN fest arriving in January, teams across all departments have entered rigorous training regimens on the VCET campus grounds.",
            image: SPORTS_ART.volleyball,
            author: "VCET Sports Council",
            likes: 145
        }
    ],
    tournaments: [
        {
            id: "tourn-carrom",
            name: "VCET Carrom Championship 2027",
            sport: "Carrom",
            tag: "Doubles Showdown",
            eventDates: "Jan 14 - Jan 17, 2027",
            venue: "VCET Gymkhana",
            teamSize: "Team of 2",
            minPlayers: 2,
            maxPlayers: 2,
            fee: "Free for VCET Students",
            rules: "Standard carrom federation rules. Team of 2 members must be from the same class/department.",
            heads: "Harsh Uradya (+91 90216 59867) | Tanvi Darade (+91 93566 29682)",
            intra: true,
            inter: true,
            status: "OPEN",
            banner: SPORTS_ART.carrom
        },
        {
            id: "tourn-chess",
            name: "AVAHAN Chess Championship 2027",
            sport: "Chess",
            tag: "Brain Duel",
            eventDates: "Jan 14 - Jan 17, 2027",
            venue: "VCET Gymkhana",
            teamSize: "Singles (1) / Dept Team (3)",
            minPlayers: 1,
            maxPlayers: 3,
            fee: "Free for VCET Students",
            rules: "FIDE rules apply. 10 min rapid games (finals 15 min). Departmental Team of 3 or Singles.",
            heads: "Seon D'silva (+91 73856 03228) | Harsh Uradya (+91 90216 59867)",
            intra: true,
            inter: true,
            status: "OPEN",
            banner: SPORTS_ART.chess
        },
        {
            id: "tourn-table-tennis",
            name: "Table Tennis Smash Cup 2027",
            sport: "Table Tennis",
            tag: "Singles & Doubles",
            eventDates: "Jan 14 - Jan 17, 2027",
            venue: "VCET Gymkhana",
            teamSize: "1 to 2 Players",
            minPlayers: 1,
            maxPlayers: 2,
            fee: "Free for VCET Students",
            rules: "Best of 3 sets to 11 points (deuce at 10-all). 2 consecutive serves per player.",
            heads: "Akshat (+91 84848 85852) | Sairaj Tamdale (+91 85910 85685)",
            intra: true,
            inter: true,
            status: "OPEN",
            banner: SPORTS_ART.tabletennis
        },
        {
            id: "tourn-badminton",
            name: "Badminton Smash Championship 2027",
            sport: "Badminton",
            tag: "Singles & Doubles",
            eventDates: "Jan 14 - Jan 17, 2027",
            venue: "VCET Indoor Badminton Court",
            teamSize: "1 to 2 Players",
            minPlayers: 1,
            maxPlayers: 2,
            fee: "Free for VCET Students",
            rules: "Mavis 350 shuttles provided. Carry own rackets. Gum soled shoes required (or barefoot). Diagonal serve compulsory.",
            heads: "Aadinath (+91 88058 43454) | Swanandi (+91 99202 45833)",
            intra: true,
            inter: true,
            status: "OPEN",
            banner: SPORTS_ART.badminton
        },
        {
            id: "tourn-box-cricket",
            name: "Box Cricket (Boys) Championship 2027",
            sport: "Box Cricket (Boys)",
            tag: "Flagship Event",
            eventDates: "Jan 14 - Jan 17, 2027",
            venue: "VCET Box Arena",
            teamSize: "8 Playing + 2 Subs",
            minPlayers: 8,
            maxPlayers: 10,
            fee: "Free for VCET Students",
            rules: "First knockout round of 4 overs (2,1,1). Both teams report 30 mins prior. Umpire & Event Head decision final.",
            heads: "Abhay Barai (+91 95039 09315) | Akash (+91 76208 51168)",
            intra: true,
            inter: false,
            status: "OPEN",
            banner: SPORTS_ART.cricket
        },
        {
            id: "tourn-girls-cricket",
            name: "Box Cricket (Girls) Cup 2027",
            sport: "Box Cricket (Girls)",
            tag: "Empower & Strike",
            eventDates: "Jan 14 - Jan 17, 2027",
            venue: "VCET Box Arena",
            teamSize: "6 Playing + 3 Subs",
            minPlayers: 6,
            maxPlayers: 9,
            fee: "Free for VCET Students",
            rules: "Max 3 teams per department (ASH 4). 6+3 players. 3 overs (1,1,1). Super over on tie.",
            heads: "Shruti (+91 89998 16035) | Anjali (+91 72197 89607)",
            intra: true,
            inter: false,
            status: "OPEN",
            banner: SPORTS_ART.cricket
        },
        {
            id: "tourn-overarm-cricket",
            name: "Overarm Cricket League 2027",
            sport: "Overarm Cricket",
            tag: "Main Oval",
            eventDates: "Jan 14 - Jan 17, 2027",
            venue: "VCET Ground",
            teamSize: "11 Playing + 3 Subs",
            minPlayers: 11,
            maxPlayers: 14,
            fee: "Free for VCET Students",
            rules: "11+3 players per team. 4 overs (2,1,1). Players allowed to carry own bats. All basic ICC cricket rules apply.",
            heads: "Yash Patil (+91 99211 22880) | Sanskar Gharat (+91 89994 03757)",
            intra: true,
            inter: false,
            status: "OPEN",
            banner: SPORTS_ART.cricket
        },
        {
            id: "tourn-kabaddi",
            name: "Pro Kabaddi Championship 2027",
            sport: "Kabaddi",
            tag: "Mat Battle",
            eventDates: "Jan 14 - Jan 17, 2027",
            venue: "VCET Indoor Mat Arena",
            teamSize: "7 Playing + 5 Subs",
            minPlayers: 7,
            maxPlayers: 12,
            fee: "Free for VCET Students",
            rules: "Played on mat in accordance with Pro Kabaddi rules. Two halves of 10 mins each with 3 min break. Shoes compulsory.",
            heads: "Prasath Jagannathan, boys (+91 91365 10646) | Mayank Patil, boys (+91 87883 34897) | Shruti, girls (+91 89998 16035) | Shravanee Pawar, girls (+91 81048 91687)",
            intra: true,
            inter: true,
            status: "OPEN",
            banner: SPORTS_ART.kabaddi
        },
        {
            id: "tourn-rink-football",
            name: "Rink Football Cup 2027",
            sport: "Rink Football",
            tag: "Fast & Furious",
            eventDates: "Jan 14 - Jan 17, 2027",
            venue: "VCET Turf Court",
            teamSize: "5 Playing + 3 Subs",
            minPlayers: 5,
            maxPlayers: 8,
            fee: "Free for VCET Students",
            rules: "10 min per half with 5 min break. In tie: 3 penalties each, then sudden death. Shoes mandatory.",
            heads: "Khushtar (+91 85520 00036) | Vansh (+91 87999 45880)",
            intra: true,
            inter: true,
            status: "OPEN",
            banner: SPORTS_ART.football
        },
        {
            id: "tourn-volleyball",
            name: "Volleyball Spikers Clash 2027",
            sport: "Volleyball",
            tag: "Best of 3 Sets",
            eventDates: "Jan 14 - Jan 17, 2027",
            venue: "VCET Volleyball Court",
            teamSize: "6 Playing + 3 Subs",
            minPlayers: 6,
            maxPlayers: 9,
            fee: "Free for VCET Students",
            rules: "Best of 3 sets of 15/21 points. No rotation rules. Full leg crossing center line is foul.",
            heads: "Hassaan (+91 99304 45544) | Kimaya (+91 96046 71980)",
            intra: true,
            inter: false,
            status: "OPEN",
            banner: SPORTS_ART.volleyball
        },
        {
            id: "tourn-footvolley",
            name: "Footvolley Showdown 2027",
            sport: "Footvolley",
            tag: "New this year",
            eventDates: "Jan 14 - Jan 17, 2027",
            venue: "VCET Volleyball Court",
            teamSize: "Team of 2",
            minPlayers: 2,
            maxPlayers: 2,
            fee: "Free for VCET Students",
            rules: "",
            heads: "Shravan (+91 95618 40620) | Mahek Tiwari (+91 91362 28105)",
            intra: true,
            inter: false,
            status: "OPEN",
            banner: ""
        },
        {
            id: "tourn-throwball",
            name: "Girls Throwball Championship",
            sport: "Throwball",
            tag: "Fast Action",
            eventDates: "Jan 14 - Jan 17, 2027",
            venue: "VCET Volleyball Court",
            teamSize: "7 Active + 2 Subs",
            minPlayers: 7,
            maxPlayers: 9,
            fee: "Free for VCET Students",
            rules: "3 sets for 11 points. Ball thrown within 3 seconds of catching with one hand above shoulder.",
            heads: "Mehek Rajput (+91 93269 64177) | Aishwarya Kadam (+91 93090 62532)",
            intra: true,
            inter: false,
            status: "OPEN",
            banner: SPORTS_ART.volleyball
        },
        {
            id: "tourn-tugofwar",
            name: "Tug of War Heavyweight Clash",
            sport: "Tug of War",
            tag: "Strength & Unity",
            eventDates: "Jan 14 - Jan 17, 2027",
            venue: "VCET Central Ground",
            teamSize: "6 Playing + 3 Subs",
            minPlayers: 6,
            maxPlayers: 9,
            fee: "Free for VCET Students",
            rules: "Weight limit: 540kg (Boys), 480kg (Girls). Best 2 of 3 wins. Both hands on rope at all times. Shoes compulsory.",
            heads: "Milind (+91 99230 16679) | Tanay (+91 83694 29193)",
            intra: true,
            inter: true,
            status: "OPEN",
            banner: SPORTS_ART.tugofwar
        },
        {
            id: "tourn-armwrestling",
            name: "Arm Wrestling Showdown 2027",
            sport: "Arm Wrestling",
            tag: "Pure Strength",
            eventDates: "Jan 14 - Jan 17, 2027",
            venue: "Main Stage Arena",
            teamSize: "Individual (1)",
            minPlayers: 1,
            maxPlayers: 1,
            fee: "Free for VCET Students",
            rules: "",
            heads: "Varun (+91 84249 41255) | Mayank Raut (+91 83810 44535)",
            intra: true,
            inter: true,
            status: "OPEN",
            banner: SPORTS_ART.armwrestling
        },
        {
            id: "tourn-pickleball",
            name: "Pickleball Open 2027",
            sport: "Pickleball",
            tag: "New this year",
            eventDates: "Jan 14 - Jan 17, 2027",
            venue: "VCET Court",
            teamSize: "Singles / Doubles",
            minPlayers: 1,
            maxPlayers: 2,
            fee: "Free for VCET Students",
            rules: "",
            heads: "Parth Apte (+91 88303 80773) | Urvi (+91 91676 99551)",
            intra: true,
            inter: false,
            status: "OPEN",
            banner: ""
        },
        {
            id: "tourn-hyrox",
            name: "Hyrox Challenge 2027",
            sport: "Hyrox",
            tag: "Fitness Race",
            eventDates: "Jan 14 - Jan 17, 2027",
            venue: "VCET Main Ground",
            teamSize: "Individual (1)",
            minPlayers: 1,
            maxPlayers: 1,
            fee: "Free for VCET Students",
            rules: "Run and workout stations in a fixed order. Fastest finish wins. Event heads explain the stations on the spot.",
            heads: "Milind (+91 99230 16679) | Tanay (+91 83694 29193)",
            intra: true,
            inter: true,
            status: "OPEN",
            banner: ""
        },
        {
            id: "tourn-deadlift",
            name: "Deadlift Challenge 2027",
            sport: "Deadlift",
            tag: "Strength",
            eventDates: "Jan 14 - Jan 17, 2027",
            venue: "VCET Gym",
            teamSize: "Individual (1)",
            minPlayers: 1,
            maxPlayers: 1,
            fee: "Free for VCET Students",
            rules: "Weight categories and lift rules are announced by the event heads before the event.",
            heads: "Dhruv (+91 92842 19008) | Vansh Bhelekar (+91 81699 57698)",
            intra: true,
            inter: true,
            status: "OPEN",
            banner: ""
        }
    ],
    registrations: [],
    trivia: [
        {
            id: 1,
            sport: "Cricket",
            question: "Who holds the record for the highest individual score in Men's One Day Internationals (ODIs)?",
            options: ["Martin Guptill (237*)", "Rohit Sharma (264)", "Virender Sehwag (219)", "Chris Gayle (215)"],
            answer: 1,
            explanation: "Rohit Sharma smashed a legendary 264 runs off 173 balls against Sri Lanka at Eden Gardens, Kolkata on 13 November 2014."
        },
        {
            id: 2,
            sport: "Kabaddi",
            question: "In standard Pro Kabaddi rules, what is the maximum duration permitted for an individual raid?",
            options: ["20 seconds", "25 seconds", "30 seconds", "40 seconds"],
            answer: 2,
            explanation: "Each raid in standard kabaddi has a strict time limit of 30 seconds."
        },
        {
            id: 3,
            sport: "Football",
            question: "Which nation won the FIFA Men's World Cup 2022 held in Qatar in a memorable penalty shootout?",
            options: ["France", "Argentina", "Croatia", "Morocco"],
            answer: 1,
            explanation: "Lionel Messi led Argentina to a 4-2 penalty shootout victory over France following an exhilarating 3-3 draw."
        },
        {
            id: 4,
            sport: "Olympics",
            question: "What was Neeraj Chopra's gold medal-winning javelin throw distance at Tokyo 2020?",
            options: ["86.48 m", "87.58 m", "88.13 m", "89.94 m"],
            answer: 1,
            explanation: "Neeraj Chopra threw 87.58 m on August 7, 2021, winning India's historic first-ever Olympic track and field gold medal."
        },
        {
            id: 5,
            sport: "Badminton",
            question: "How many points does a player or pair need to win a standard BWF international badminton game?",
            options: ["15 points", "21 points", "25 points", "11 points"],
            answer: 1,
            explanation: "Standard BWF badminton matches are played as best-of-three games to 21 points with a 2-point clear margin required in case of deuce (capped at 30)."
        },
        {
            id: 6,
            sport: "Basketball",
            question: "Which player has scored the most total regular-season points in NBA history?",
            options: ["Michael Jordan", "Kareem Abdul-Jabbar", "LeBron James", "Kobe Bryant"],
            answer: 2,
            explanation: "LeBron James surpassed Kareem Abdul-Jabbar's 38,387 points on February 7, 2023, becoming the NBA's all-time scoring leader."
        },
        {
            id: 7,
            sport: "Athletics",
            question: "In what year did Usain Bolt set the unbroken 100m world record of 9.58 seconds?",
            options: ["2008 Beijing", "2009 Berlin", "2012 London", "2016 Rio"],
            answer: 1,
            explanation: "Usain Bolt ran 9.58s at the World Athletics Championships in Berlin on 16 August 2009."
        },
        {
            id: 8,
            sport: "Volleyball",
            question: "How many maximum ball touches are allowed per side before the ball must cross the net in volleyball?",
            options: ["2 touches", "3 touches", "4 touches", "5 touches"],
            answer: 1,
            explanation: "Teams have up to 3 touches (not counting a block contact) to return the ball over the net."
        }
    ],
    leaderboard: makeEmptyLeaderboard(['2027', '2026', '2025', '2024', '2023', '2022']),
    gallery: [
        {
            id: "gal-2025-aftermovie",
            year: "2025",
            sport: "Fest Aftermovie",
            type: "video",
            title: "VCET AVAHAN 2025 Official Aftermovie",
            caption: "Relive 3 electric days of passion, athleticism, adrenaline, and triumphs from AVAHAN 2025.",
            videoEmbedUrl: "https://www.youtube-nocookie.com/embed/H1Qt0MZ2cLQ",
            videoDirectUrl: "https://youtu.be/H1Qt0MZ2cLQ?si=58g2Ego_L3TFR-az",
            thumb: "https://img.youtube.com/vi/H1Qt0MZ2cLQ/hqdefault.jpg"
        },
        {
            id: "gal-2023-aftermovie",
            year: "2023",
            sport: "Fest Aftermovie",
            type: "video",
            title: "VCET AVAHAN 2023 Highlights & Triumphs",
            caption: "The spirit of sportsmanship, roar of the crowd, and iconic championship moments from AVAHAN 2023.",
            videoEmbedUrl: "https://www.youtube-nocookie.com/embed/83ZDYcDFFkU",
            videoDirectUrl: "https://youtu.be/83ZDYcDFFkU?si=99_A1XjU5rlprpj0",
            thumb: "https://img.youtube.com/vi/83ZDYcDFFkU/hqdefault.jpg"
        },
        {
            id: "gal-2022-aftermovie",
            year: "2022",
            sport: "Fest Aftermovie",
            type: "video",
            title: "VCET AVAHAN 2022 Memories & Action",
            caption: "Throwback to the high-voltage return of AVAHAN sports festival on the VCET campus ground in 2022.",
            videoEmbedUrl: "https://www.youtube-nocookie.com/embed/v5vAzR6UEYE",
            videoDirectUrl: "https://youtu.be/v5vAzR6UEYE?si=_GjVsFX7p0s7DoMV",
            thumb: "https://img.youtube.com/vi/v5vAzR6UEYE/hqdefault.jpg"
        }
    ]
};

/* Links and the payment contact, changed in Admin > Contact & WhatsApp. */
const SITE_LINKS = {
    waCommunity: 'https://chat.whatsapp.com/KCJFNR4DXec84xSB6KgYnB',
    regIntra: '', regInter: '', regFaculty: '',   // the registration pages; an empty one uses waCommunity
    contactName: 'Mehek Rajput', contactRole: 'Deputy Sports Secretary', contactPhone: '+91 93269 64177',   // who to call about a payment
    groupPhoto: ''
};

const RULEBOOK_HEADS = {
    'tourn-carrom': "Harsh Uradya (+91 90216 59867) | Tanvi Darade (+91 93566 29682)",
    'tourn-chess': "Seon D'silva (+91 73856 03228) | Harsh Uradya (+91 90216 59867)",
    'tourn-table-tennis': "Akshat (+91 84848 85852) | Sairaj Tamdale (+91 85910 85685)",
    'tourn-badminton': "Aadinath (+91 88058 43454) | Swanandi (+91 99202 45833)",
    'tourn-box-cricket': "Abhay Barai (+91 95039 09315) | Akash (+91 76208 51168)",
    'tourn-girls-cricket': "Shruti (+91 89998 16035) | Anjali (+91 72197 89607)",
    'tourn-overarm-cricket': "Yash Patil (+91 99211 22880) | Sanskar Gharat (+91 89994 03757)",
    'tourn-kabaddi': "Prasath Jagannathan, boys (+91 91365 10646) | Mayank Patil, boys (+91 87883 34897) | Shruti, girls (+91 89998 16035) | Shravanee Pawar, girls (+91 81048 91687)",
    'tourn-rink-football': "Khushtar (+91 85520 00036) | Vansh (+91 87999 45880)",
    'tourn-volleyball': "Hassaan (+91 99304 45544) | Kimaya (+91 96046 71980)",
    'tourn-footvolley': "Shravan (+91 95618 40620) | Mahek Tiwari (+91 91362 28105)",
    'tourn-throwball': "Mehek Rajput (+91 93269 64177) | Aishwarya Kadam (+91 93090 62532)",
    'tourn-tugofwar': "Milind (+91 99230 16679) | Tanay (+91 83694 29193)",
    'tourn-armwrestling': "Varun (+91 84249 41255) | Mayank Raut (+91 83810 44535)",
    'tourn-pickleball': "Parth Apte (+91 88303 80773) | Urvi (+91 91676 99551)",
    'tourn-hyrox': "Milind (+91 99230 16679) | Tanay (+91 83694 29193)",
    'tourn-deadlift': "Dhruv (+91 92842 19008) | Vansh Bhelekar (+91 81699 57698)"
};

const HYROX_FORM = {
    id: '1hUdy-pSs9Ixg81DGZFELn9Zhu11PG7OaN8zg9VDG6Ns',
    url: 'https://docs.google.com/forms/d/e/1FAIpQLSerlPzYup7nEw8O1Ug1ZfxESsyhEcdAF33s0AWepL48mA8DTQ/viewform',
    edit: 'https://docs.google.com/forms/d/1hUdy-pSs9Ixg81DGZFELn9Zhu11PG7OaN8zg9VDG6Ns/edit'
};

// Venues from the committee, 30 December 2026
const VENUES = {
    'tourn-carrom': 'VCET Gymkhana',
    'tourn-chess': 'VCET Gymkhana',
    'tourn-table-tennis': 'VCET Gymkhana',
    'tourn-badminton': 'VCET Indoor Badminton Court',
    'tourn-box-cricket': 'VCET Box Arena',
    'tourn-girls-cricket': 'VCET Box Arena',
    'tourn-overarm-cricket': 'VCET Ground',
    'tourn-footvolley': 'VCET Volleyball Court',
    'tourn-throwball': 'VCET Volleyball Court'
};

const FACULTY_SPORTS = ['tourn-chess', 'tourn-carrom', 'tourn-table-tennis', 'tourn-box-cricket', 'tourn-girls-cricket'];

/* Brings older saved data up to date: past editions are videos only, with a place for 2026 and 2024 */
function upgradeStore(d) {
    if ((d.v || 0) < 2) {
        d.gallery = (d.gallery || []).filter(g => g.type === 'video');
        ['2026', '2024'].forEach(y => {
            if (!d.gallery.some(g => String(g.year) === y)) d.gallery.push({ id: `gal-${y}-aftermovie`, year: y, sport: 'Fest Aftermovie', type: 'video', title: `VCET AVAHAN ${y} Aftermovie`, caption: '', videoEmbedUrl: '', videoDirectUrl: '', thumb: '' });
        });
        d.v = 2;
    }
    if (d.v < 3) {   // the sports faculty can enter; changed in Admin > Sports & squads > Edit
        (d.tournaments || []).forEach(t => { if (FACULTY_SPORTS.includes(t.id) && t.faculty === undefined) t.faculty = true; });
        d.v = 3;
    }
    if (d.v < 4) {   // event heads and team sizes from the rulebook of 29 December 2026; its rules and fees are in js/rules.js
        (d.tournaments || []).forEach(t => {
            delete t.fee;
            if (RULEBOOK_HEADS[t.id]) t.heads = RULEBOOK_HEADS[t.id];
            if (RULEBOOK_HEADS[t.id] && !['tourn-badminton', 'tourn-chess'].includes(t.id)) t.rules = '';   // the full rules are in the rulebook
            if (t.id === 'tourn-hyrox') { t.teamSize = 'Team of 2: mixed, boys or girls'; t.minPlayers = 2; }
            if (t.id === 'tourn-carrom') { t.teamSize = 'Singles / Doubles'; t.minPlayers = 1; }
            if (t.id === 'tourn-volleyball') t.inter = true;   // now in the inter fee list and the rulebook
        });
        d.v = 4;
    }
    if (d.v < 5) {   // changes of 30 December 2026
        (d.tournaments || []).forEach(t => {
            if (t.id === 'tourn-kabaddi') t.inter = false;   // VCET departments only
            if (t.id === 'tourn-armwrestling') t.teamSize = 'Individual, 4 weight categories';
            if (t.id === 'tourn-hyrox') {                    // one form for VCET and other colleges
                t.heads = RULEBOOK_HEADS[t.id];
                t.teamSize = 'Team of 2: boys, girls or mixed';
                t.minPlayers = t.maxPlayers = 2;
                t.forms = { shared: HYROX_FORM };
            }
        });
        d.v = 5;
    }
    if (d.v < 6) {   // venues
        (d.tournaments || []).forEach(t => { if (VENUES[t.id]) t.venue = VENUES[t.id]; });
        d.v = 6;
    }
    d.site = Object.assign({}, SITE_LINKS, d.site || {});
    if (!Array.isArray(d.people) && typeof COMMITTEE !== 'undefined') d.people = COMMITTEE.map((m, i) => ({ id: 'm' + (i + 1), name: m.name, post: m.post || '', level: m.level, dept: m.dept || '', phone: m.phone || '', photo: m.photo || '' }));
    return d;
}

// Initialize localStorage with VCET AVAHAN data
function initializeStore() {
    const existing = localStorage.getItem('avahan_data_2027');
    if (!existing || existing.includes('tourn-cricket-2027-legacy') || !existing.includes('EXTC')) {
        localStorage.setItem('avahan_data_2027', JSON.stringify(AVAHAN_DEFAULT_DATA));
    }
}

function getStore() {
    initializeStore();
    try {
        const data = JSON.parse(localStorage.getItem('avahan_data_2027')) || AVAHAN_DEFAULT_DATA;
        // Older saved data has no standings yet
        if (!data.leaderboard) data.leaderboard = makeEmptyLeaderboard(['2027', '2026', '2025', '2024', '2023', '2022']);
        return upgradeStore(data);
    } catch (e) {
        console.error("Error reading store", e);
        return AVAHAN_DEFAULT_DATA;
    }
}

function saveStore(data) {
    localStorage.setItem('avahan_data_2027', JSON.stringify(data));
    // Committee members: send the change to the live site
    if (typeof cloudQueuePush === 'function') cloudQueuePush();
}
