/**
 * AVAHAN 2027 rulebook, the same rules as the rulebook PDF.
 * Each group has a heading and its rules. Put ** around words to make them bold.
 */
const RULEBOOK = {
    common: [
        { head: "Match day", list: [
            "Report **half an hour before** the match.",
            "**Undertaking letters and shoes** are compulsory.",
            "Only the **team leader** will contact the event coordinator during matches."
        ] },
        { head: "ID cards", list: [
            "Every player needs a **college ID card** for verification at the match.",
            "Without a proper ID card, bring the **current year's fee receipt and a photo ID proof**."
        ] },
        { head: "Fair play", list: [
            "A player can only play in a **single team**.",
            "Any **violence** by a team member will disqualify the team.",
            "**Verbal or physical abuse** towards referees, event heads, coordinators, audience or other teams may **disqualify every team and player involved**."
        ] },
        { head: "Decisions", list: [
            "The **referee, umpire and event head** have the final decision in every sport.",
            "Any other rules will be explained at the venue."
        ] }
    ],
    // Other colleges: fees and prize pools as in the rulebook. Only inter-college events have a prize pool; VCET and faculty events have medals.
    fees: [
        { sport: 'carrom', event: 'Carrom singles', team: '1', fee: '₹150', prize: '₹1,000' },
        { sport: 'carrom', event: 'Carrom doubles', team: '2', fee: '₹300', prize: '₹2,000' },
        { sport: 'chess', event: 'Chess', team: '1', fee: '₹150', prize: '₹1,500' },
        { sport: 'table tennis', event: 'Table tennis', team: '2', fee: '₹150', prize: '₹1,000' },
        { sport: 'badminton', event: 'Badminton singles', team: '1', fee: '₹250', prize: '₹1,500' },
        { sport: 'badminton', event: 'Badminton doubles', team: '2', fee: '₹400', prize: '₹2,500' },
        { sport: 'rink football', event: 'Rink football', team: '6+3', fee: '₹1,000', prize: '₹6,000' },
        { sport: 'tug of war', event: 'Tug of war', team: '6+3', fee: '₹800', prize: '₹4,000' },
        { sport: 'volleyball', event: 'Volleyball', team: '6+3', fee: '₹700', prize: '₹6,000' },
        { sport: 'arm wrestling', event: 'Arm wrestling', team: '1', fee: '₹300', prize: '₹6,000' },
        { sport: 'hyrox', event: 'HYROX mixed', team: '2', fee: '₹500', prize: '₹4,000' },
        { sport: 'hyrox', event: 'HYROX boys', team: '2', fee: '₹500', prize: '₹4,000' },
        { sport: 'hyrox', event: 'HYROX girls', team: '2', fee: '₹500', prize: '₹4,000' },
        { sport: 'deadlift', event: 'Deadlift', team: '1', fee: '₹300', prize: '₹4,000' }
    ],
    // VCET departments and faculty: the committee's updated intra list (30 Dec 2026)
    intraFees: [
        { sport: 'carrom', event: 'Carrom singles', fee: '₹100' },
        { sport: 'carrom', event: 'Carrom mixed doubles', fee: '₹200' },
        { sport: 'carrom', event: 'Carrom departmental', fee: '₹300' },
        { sport: 'chess', event: 'Chess', fee: '₹100' },
        { sport: 'chess', event: 'Chess team of 3', fee: '₹180' },
        { sport: 'table tennis', event: 'Table tennis singles', fee: '₹100' },
        { sport: 'table tennis', event: 'Table tennis doubles', fee: '₹180' },
        { sport: 'table tennis', event: 'Table tennis departmental', fee: '₹300' },
        { sport: 'badminton', event: 'Badminton singles', fee: '₹150' },
        { sport: 'badminton', event: 'Badminton doubles', fee: '₹250' },
        { sport: 'badminton', event: 'Badminton mixed doubles', fee: '₹250' },
        { sport: 'box cricket', event: 'Box cricket', fee: '₹600' },
        { sport: 'overarm', event: 'Overarm cricket', fee: '₹800' },
        { sport: 'kabaddi', event: 'Kabaddi', fee: '₹600' },
        { sport: 'rink football', event: 'Rink football', fee: '₹600' },
        { sport: 'volleyball', event: 'Volleyball', fee: '₹600' },
        { sport: 'footvolley', event: 'Footvolley', fee: '₹600' },
        { sport: 'throwball', event: 'Throwball', fee: '₹600' },
        { sport: 'tug of war', event: 'Tug of war', fee: '₹600' },
        { sport: 'arm wrestling', event: 'Arm wrestling', fee: '₹150' },
        { sport: 'pickleball', event: 'Pickleball singles', fee: '₹100' },
        { sport: 'pickleball', event: 'Pickleball doubles', fee: '₹200' },
        { sport: 'hyrox', event: 'HYROX', fee: '₹500' },
        { sport: 'deadlift', event: 'Deadlift', fee: '₹200' }
    ],
    sports: [
        {
            sport: 'Carrom Singles', match: 'carrom', tagline: 'Aim. Strike. Conquer.', tags: ['1 player', 'Elimination', 'Standard rules'],
            rules: [
                { head: "Match day", list: [
                    "**Standard carrom rules** will be followed.",
                    "**College ID and Government ID** are compulsory.",
                    "Players who do not come on time will be **disqualified from the round**."
                ] },
                { head: "Playing other sports too?", list: [
                    "Tell the organizers **beforehand** in the group, with your name and the other sports.",
                    "Only the **actual players** should be in the group, not coordinators or representatives."
                ] }
            ]
        },
        {
            sport: 'Carrom Doubles', match: 'carrom', tagline: 'Strike. Aim. Win.', tags: ['2 players', 'Same college', 'Elimination'],
            rules: [
                { head: "Match day", list: [
                    "Both players must be from the **same college**.",
                    "**Standard carrom rules** will be followed.",
                    "Teams that do not come on time will be **disqualified from the round**."
                ] },
                { head: "Playing other sports too?", list: [
                    "Tell the organizers **beforehand** in the group, with your name and the other sports."
                ] }
            ]
        },
        {
            sport: 'Chess', match: 'chess', tagline: 'Strategy beyond limits.', tags: ['Knockout', 'FIDE rules', 'Rapid 10 min'],
            rules: [
                { head: "Match format", list: [
                    "**Knockout** matches, with all **FIDE rules**.",
                    "**10 minute rapid** games, no increment.",
                    "Final game: **15 minutes**.",
                    "Ties are decided by **5+0 tie-break** games."
                ] },
                { head: "Match day", list: [
                    "**College ID and Government ID** are compulsory."
                ] }
            ]
        },
        {
            sport: 'Badminton', match: 'badminton', tagline: 'Play. Rally. Compete. Repeat.', tags: ['Singles / doubles', 'Standard rules'],
            rules: [
                { head: "Match day", list: [
                    "Report to **either event head** before your scheduled match."
                ] },
                { head: "What to wear", list: [
                    "**Gym soled shoes**. Players without them will have to play barefoot.",
                    "Shorts, trackpants or skirts, with a **sleeved T-shirt**."
                ] },
                { head: "On court", list: [
                    "**Standard badminton rules** will be followed.",
                    "Service must be **underhand and diagonal**.",
                    "**No touching the net** with the racket or body.",
                    "Double hit or carry is not allowed."
                ] }
            ]
        },
        {
            sport: "Table Tennis", match: "table tennis", tagline: "Spin. Smash. Score.", tags: ["Best of 3 sets", "11 points"],
            rules: [
                { head: "Match format", list: [
                    "**Best of 3 sets**, each set of **11 points**.",
                    "At **10-all**, the player who scores **2 consecutive points** wins. Service alternates during this."
                ] },
                { head: "Service", list: [
                    "The **toss** decides the 1st service. After that, service changes **every 2 serves**.",
                    "Net touch on service is a **re-serve**."
                ] },
                { head: "Doubles", list: [
                    "Both players must be from the **same class**.",
                    "On service, the ball must bounce on the **right half** of the table on both sides.",
                    "After your two serves, **swap sides** with your partner."
                ] },
                { head: "Fouls", list: [
                    "**2 touches in a row** by the same player.",
                    "Body touch."
                ] }
            ]
        },
        {
            sport: 'Kabaddi', match: 'kabaddi', tagline: 'Kabaddi is a state of mind.', tags: ['7 + 5 squad', 'Pro Kabaddi rules', '2 × 10 min'],
            rules: [
                { head: "Match format", list: [
                    "**Pro Kabaddi rules**, played on the **mat**.",
                    "Two halves of **10 min**, with a **3 min break**.",
                    "A tie is decided by **5 raids each**."
                ] },
                { head: "Teams", list: [
                    "All players must be from the **same department**.",
                    "Only **5 substitutions** in a match and **2 timeouts** in each half."
                ] }
            ]
        },
        {
            sport: 'Rink Football', match: 'rink football', tagline: 'Small court, bigger passion.', tags: ['6 + 3 squad', 'On turf', '2 × 10 min'],
            rules: [
                { head: "Match format", list: [
                    "Two halves of **10 min**, with a **5 min break**.",
                    "Matches will be played on **turf**.",
                    "If it is a tie, each side gets **3 penalties**.",
                    "If it is still a tie, **sudden death** will be declared."
                ] },
                { head: "Remember", list: [
                    "Teams that do not report **30 mins before** their match will be **disqualified**.",
                    "No decision will be changed because of **video footage** from spectators or players."
                ] }
            ]
        },
        {
            sport: 'Tug of War', match: 'tug', tagline: 'Same spirit. Brighter tomorrow.', tags: ['6 + 3 squad', 'Best of 3 rounds', '540 kg / 480 kg'],
            rules: [
                { head: "Match format", list: [
                    "**Best of 3 rounds**.",
                    "Maximum team weight: **540kg for boys**, **480kg for girls**."
                ] },
                { head: "On the rope", list: [
                    "**Both hands** shall be on the rope at all times.",
                    "Only the **anchor** may wrap the rope around the body.",
                    "Do not suddenly **let go of the rope** to make the other team fall."
                ] },
                { head: "Cautions", list: [
                    "Lifting backward and **dropping to the ground**.",
                    "Resting a hand on the ground, or **pushing along the ground** while pulling.",
                    "After **two warnings** in any one pull, a team can be disqualified."
                ] }
            ]
        },
        {
            sport: 'Volleyball', match: 'volley', tagline: 'Rise. Spike. Win.', tags: ['6 + 3 squad', 'Best of 3 sets', '15 / 21 points'],
            rules: [
                { head: "Match format", list: [
                    "**Best of three sets**, played to **15/21 points**.",
                    "At **14-all or 20-all**, a set needs a **2-point lead**.",
                    "If the match goes to a third set, the **toss** decides the service.",
                    "Only **2 time-outs** in each set."
                ] },
                { head: "Play", list: [
                    "**No rotation** rules.",
                    "**3 players** on the team shall serve.",
                    "The ball should go to the opponent's court in **max 3 touches**."
                ] },
                { head: "Fouls", list: [
                    "**Full-leg crossing** of the center line.",
                    "**2 touches in a row** by the same player."
                ] }
            ]
        },
        {
            sport: "Arm Wrestling", match: "arm wrestling", tagline: "Same spirit. Brighter tomorrow.", tags: ["Individual", "4 weight categories"],
            interRules: [
                { head: "Prizes in each category", list: [
                    "**10 or more players**: ₹1,000 for 1st and ₹500 for 2nd.",
                    "**5 to 9 players**: ₹500 for 1st and ₹300 for 2nd."
                ] }
            ],
            rules: [
                { head: "Weight categories", list: [
                    "**Under 65 kg**, **under 75 kg**, **under 85 kg** and **open**.",
                    "A category with **less than 5 players** is merged with another category."
                ] },
                { head: "The match", list: [
                    "Shoulders must be in a **square position** before the match starts.",
                    "Thumb knuckles must be visible, with **no twisting of the wrist** before the start.",
                    "Touch the **opponent's palm to the touchpad** to win."
                ] },
                { head: "Fouls", list: [
                    "Bending the wrist, moving the fingers or **re-gripping** after the referee sets the grip.",
                    "A **false start**, or an intentional **slip-out**.",
                    "Touching your body to your hand.",
                    "A **second foul** forfeits the match."
                ] }
            ]
        },
        {
            sport: "HYROX", match: "hyrox", tagline: "Same spirit. Brighter tomorrow.", tags: ["Teams of 2", "3 categories"],
            rules: [
                { head: "Categories", list: [
                    "**Boys**: 2 boys.",
                    "**Girls**: 2 girls.",
                    "**Mixed**: 1 boy and 1 girl."
                ] },
                { head: "The race", list: [
                    "Start with a **warmup**, then **run 200M before each station**.",
                    "**Car Deadlift**: 30 reps.",
                    "**Sled pull and Sled push**.",
                    "**Yoke carry**: 50M.",
                    "**Round round farmers carry**: 10 rounds.",
                    "**Sand ball throw**.",
                    "**Final run**: 200M."
                ] }
            ]
        },
        {
            sport: "Deadlift", match: "deadlift", tagline: "Same spirit. Brighter tomorrow.", tags: ["Individual", "3 attempts", "GL points"],
            rules: [
                { head: "Weight categories", list: [
                    "**Below 65 kg**, **65–75 kg**, **75–85 kg** and **above 85 kg**.",
                    "The winner is decided by the **GL Point System**."
                ] },
                { head: "Attempts", list: [
                    "Each lifter gets **3 attempts**.",
                    "Submit your next attempt **within 1 minute**. If late, **2.5 kg is added** after a successful lift, or the same weight is repeated after a failed one."
                ] },
                { head: "The lift", list: [
                    "Face the front of the platform, with the bar flat in front of your feet.",
                    "Finish standing erect, **knees locked** and **shoulders back**.",
                    "Do not lower the bar before the referee's **“DOWN”** signal."
                ] },
                { head: "Safety", list: [
                    "Lifters must **sign an undertaking** in front of the Event Head. A photograph will be taken.",
                    "The College Sports Committee will not be responsible for injuries."
                ] }
            ]
        }
    ],
    contact: { name: 'Pranav Balgude', phone: '+91 92211 01444' }
};

// Rules grouped under their headings, with **key words** in bold
function rulesHtml(groups) {
    const line = x => escapeHtml(x).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>');
    return groups.map(g => `<div class="rg"><h5>${escapeHtml(g.head)}</h5><ul>${g.list.map(x => `<li>${line(x)}</li>`).join('')}</ul></div>`).join('');
}

let ruleSport = 0;

function renderRulebook() {
    const common = document.getElementById('rbCommon');
    const chips = document.getElementById('rbSports');
    const body = document.getElementById('rbSportRules');
    const fees = document.getElementById('rbFees');
    const modal = document.getElementById('rbModalRules');
    if (modal) modal.innerHTML = rulesHtml(RULEBOOK.common);
    if (common) common.innerHTML = rulesHtml(RULEBOOK.common);
    if (chips) chips.innerHTML = RULEBOOK.sports.map((s, i) => `<button class="${i === ruleSport ? 'active' : ''}" onclick="ruleSport=${i}; renderRulebook()">${escapeHtml(s.sport)}</button>`).join('');
    const s = RULEBOOK.sports[ruleSport];
    if (body && s) body.innerHTML = `
        <div class="rb-sport-head">
            <h3>${escapeHtml(s.sport)}</h3>
            <p>${escapeHtml(s.tagline)}</p>
            <div class="rb-tags">${s.tags.map(t => `<span>${escapeHtml(t)}</span>`).join('')}</div>
        </div>
        <div class="rules-g">${rulesHtml(s.rules)}</div>`;
    if (fees) fees.innerHTML = `
        <thead><tr><th>Event</th><th>Team</th><th>Entry fee</th><th>Prize pool</th></tr></thead>
        <tbody>${RULEBOOK.fees.map(f => `<tr><td class="strong">${escapeHtml(f.event)}</td><td class="num">${escapeHtml(f.team)}</td><td class="num">${escapeHtml(f.fee)}</td><td class="num">${escapeHtml(f.prize)}</td></tr>`).join('')}</tbody>`;
    if (typeof refreshIcons === 'function') refreshIcons();
}

document.addEventListener('DOMContentLoaded', renderRulebook);
