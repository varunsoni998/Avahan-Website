/**
 * AVAHAN 2027 rulebook, from the committee's rulebook PDF.
 * Edit the text here to change the Rules section on the website.
 */
const RULEBOOK = {
    common: [
        'Teams report half an hour before their match.',
        'A player can only play in a single team.',
        "The event head's decision is final.",
        'A team is disqualified if any team member is involved in violence.',
        "Every player's college ID card is checked at the match. Without a proper ID card, bring this year's fee receipt and a photo ID.",
        'Undertaking letters and shoes are compulsory.',
        'Only the team leader contacts the event coordinator during matches.',
        'Verbal or physical abuse of referees, event heads, coordinators, the audience or other teams can disqualify every team and player involved.'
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
                'Standard carrom rules are followed.',
                'Players report 30 minutes before the match.',
                "The referee's decision is final. No arguments.",
                'Other rules are announced on the spot.',
                'If you are also in other sports, tell the organisers beforehand with your name and the other sports.',
                'Only the actual players go in the group, not coordinators or representatives.',
                'A player who does not arrive on time is disqualified from the round.',
                'College ID and a government ID are compulsory.'
            ]
        },
        {
            sport: 'Carrom Doubles', match: 'carrom', tagline: 'Strike. Aim. Win.', tags: ['2 players', 'Same college', 'Elimination'],
            rules: [
                'Standard carrom rules are followed.',
                'Players report 30 minutes before the match.',
                'Both players in a pair must be from the same college.',
                'A player cannot appear in more than one pair.',
                'If you are also in other sports, tell the organisers beforehand with your name and the other sports.',
                'A pair that does not arrive on time is disqualified from the round.',
                "The referee's decision is final. No arguments.",
                'Other rules are announced on the spot.'
            ]
        },
        {
            sport: 'Chess', match: 'chess', tagline: 'Strategy beyond limits.', tags: ['Knockout', 'FIDE rules', 'Rapid 10 min'],
            rules: [
                'Knockout matches.',
                'All FIDE rules apply.',
                '10-minute rapid games, no increment. The final is 15 minutes.',
                'Ties are decided by 5+0 tie-break games.',
                'Players report 30 minutes before the match.',
                "In any dispute, the event head's decision is final.",
                'The number of rounds depends on the number of players.',
                'College ID and a government ID are compulsory.'
            ]
        },
        {
            sport: 'Badminton', match: 'badminton', tagline: 'Play. Rally. Compete. Repeat.', tags: ['Singles / doubles', 'Standard rules'],
            rules: [
                'Report to either event head before your scheduled match.',
                'All standard badminton rules apply.',
                "The umpire's decision is final.",
                'Players without non-marking gym shoes play barefoot.',
                'Shorts, track pants or skirts are fine. T-shirts must have sleeves.',
                'Underhand, diagonal service is compulsory.',
                'Touching the net with the racket or body is not allowed.',
                'The shuttle must land inside the court lines. Double hits or carries are faults.',
                'Clear any doubts before the match. Other instructions are given at the venue.'
            ]
        },
        {
            sport: "Table Tennis", match: "table tennis", tagline: "Spin. Smash. Score.", tags: ["Best of 3 sets", "11 points"],
            rules: [
                "Every match is best of 3 sets, and every set is to 11 points.",
                "Each player serves twice in a row, then the serve changes. The referee tosses to decide the first serve.",
                "At 10-all, the first to win 2 points in a row takes the set. Serves alternate during this.",
                "A serve that touches the net is played again.",
                "Two touches in a row by the same player is a foul. Touching the ball with the body is not allowed.",
                "On serve, the ball bounces only on the right half of the table for both server and receiver.",
                "Doubles: both players must be from the same class. After your two serves, swap sides with your partner.",
                "A player cannot appear in more than one team.",
                "The referee's decision is final."
            ]
        },
        {
            sport: 'Kabaddi', match: 'kabaddi', tagline: 'Kabaddi is a state of mind.', tags: ['7 + 5 squad', 'Pro Kabaddi rules', '2 × 10 min'],
            rules: [
                'Squad of 7 players plus 5 substitutes.',
                'All team members must be from the same department.',
                'Played on the mat. Shoes are compulsory.',
                'Only 5 substitutions are allowed in a match.',
                'Pro Kabaddi rules apply.',
                'Two halves of 10 minutes with a 3-minute break.',
                '2 timeouts in each half.',
                'A tie is decided by 5 raids each.',
                "The referee's decision is final in matches. The event head decides on any other issue."
            ]
        },
        {
            sport: 'Rink Football', match: 'rink football', tagline: 'Small court, bigger passion.', tags: ['6 + 3 squad', 'On turf', '2 × 10 min'],
            rules: [
                'Squad of 6 players plus 3 substitutes.',
                'A player cannot play for 2 or more teams.',
                'A tie goes to 3 penalties each, then sudden death.',
                'Two halves of 10 minutes with a 5-minute break.',
                'Teams report 30 minutes before their match or are disqualified.',
                'No decision is changed because of video from spectators or players.',
                "The event head's decision is final.",
                'Matches are played on turf. Other rules are explained on the spot.'
            ]
        },
        {
            sport: 'Tug of War', match: 'tug', tagline: 'Same spirit. Brighter tomorrow.', tags: ['6 + 3 squad', 'Best of 3 rounds', '540 kg / 480 kg'],
            rules: [
                'Team of 6 plus 3 substitutes.',
                '3 rounds. The team that wins 2 rounds wins.',
                'Maximum team weight: 540 kg for boys, 480 kg for girls.',
                'Lifting backward and dropping to the ground earns a caution.',
                'Both hands stay on the rope at all times. Resting a hand on the ground or pushing along it earns a caution.',
                'Teams may not suddenly let go of the rope to make the other team fall.',
                'Only the anchor may wrap the rope around their body.',
                'Two warnings in one pull can be given before disqualification.',
                'Shoes are compulsory. The team leader signs the undertaking form before the match.',
                "The referee's decision is final."
            ]
        },
        {
            sport: 'Volleyball', match: 'volley', tagline: 'Rise. Spike. Win.', tags: ['6 + 3 squad', 'Best of 3 sets', '15 / 21 points'],
            rules: [
                'Matches are best of three sets.',
                'Squad of 6 players plus 3 substitutes.',
                'If the match goes to a third set, a toss decides the serve.',
                'Only 2 time-outs per set.',
                'No rotation rules.',
                'A full leg crossing the centre line is a foul.',
                'The ball must cross the net within 3 touches. Two touches in a row by one player is a foul.',
                'Sets are to 15 or 21 points. At 14-all or 20-all, a set needs a 2-point lead.',
                '3 players on the team serve.',
                "The referee's decision is final. Other rules are explained on the spot."
            ]
        },
        {
            sport: "Arm Wrestling", match: "arm wrestling", tagline: "Same spirit. Brighter tomorrow.", tags: ["Individual", "4 weight categories"],
            interRules: [
                "Prize in each category with 10 or more players: ₹1,000 for 1st and ₹500 for 2nd.",
                "Prize in a category with 5 to 9 players: ₹500 for 1st and ₹300 for 2nd."
            ],
            rules: [
                "Four weight categories: under 65 kg, under 75 kg, under 85 kg and open.",
                "A category with fewer than 5 players is merged with another category.",
                "Both players keep their shoulders square before the match starts.",
                "Start with at least one foot on the ground. After the \"go\", both feet may leave the ground.",
                "To win, press your opponent's palm to the touchpad.",
                "Bending the wrist, moving the fingers or re-gripping after the referee sets the grip is a foul.",
                "A false start or an intentional slip-out is a foul. A second foul loses the match.",
                "The thumb knuckles of both players stay visible to the referee. No twisting the wrist before the start.",
                "Your body may not touch your hand at any time.",
                "The referee's decision is final."
            ]
        },
        {
            sport: "HYROX", match: "hyrox", tagline: "Same spirit. Brighter tomorrow.", tags: ["Teams of 2", "3 categories"],
            rules: [
                "Three categories: boys (2 boys), girls (2 girls) and mixed (1 boy and 1 girl).",
                "VCET and other college teams use the same form.",
                "Warm up first. Then run 200 m before every station below, and 200 m again to finish.",
                "Station 1: car deadlift, 30 reps.",
                "Station 2: sled pull and sled push.",
                "Station 3: yoke carry, 50 m.",
                "Station 4: round-round farmer's carry, 10 rounds.",
                "Station 5: sand ball throw.",
                "All other rules are explained at the venue."
            ]
        },
        {
            sport: "Deadlift", match: "deadlift", tagline: "Same spirit. Brighter tomorrow.", tags: ["Individual", "3 attempts", "GL points"],
            rules: [
                "Weight categories: below 65 kg, 65–75 kg, 75–85 kg and above 85 kg.",
                "Each lifter gets 3 attempts.",
                "Give your next attempt to the score table within 1 minute. If you are late, 2.5 kg is added after a good lift, or the same weight is repeated after a failed one.",
                "Face the front of the platform, with the bar flat in front of your feet.",
                "Finish standing straight, knees locked and shoulders back.",
                "Do not lower the bar until the referee lowers an arm and says \"DOWN\".",
                "The winner is decided by the GL Point System.",
                "Every lifter signs an undertaking in front of the event head, and a photo is taken while signing. The College Sports Committee is not responsible for injuries."
            ]
        }
    ],
    contact: { name: 'Pranav Balgude', phone: '+91 92211 01444' }
};

let ruleSport = 0;

function renderRulebook() {
    const common = document.getElementById('rbCommon');
    const chips = document.getElementById('rbSports');
    const body = document.getElementById('rbSportRules');
    const fees = document.getElementById('rbFees');
    const modal = document.getElementById('rbModalRules');
    if (modal) modal.innerHTML = RULEBOOK.common.map((r, i) => `<li><span class="n">${String(i + 1).padStart(2, '0')}</span><div><p>${escapeHtml(r)}</p></div></li>`).join('');
    if (common) common.innerHTML = RULEBOOK.common.map((r, i) => `<li><span class="n">${i + 1}</span><span>${escapeHtml(r)}</span></li>`).join('');
    if (chips) chips.innerHTML = RULEBOOK.sports.map((s, i) => `<button class="${i === ruleSport ? 'active' : ''}" onclick="ruleSport=${i}; renderRulebook()">${escapeHtml(s.sport)}</button>`).join('');
    const s = RULEBOOK.sports[ruleSport];
    if (body && s) body.innerHTML = `
        <div class="rb-sport-head">
            <h3>${escapeHtml(s.sport)}</h3>
            <p>${escapeHtml(s.tagline)}</p>
            <div class="rb-tags">${s.tags.map(t => `<span>${escapeHtml(t)}</span>`).join('')}</div>
        </div>
        <ol class="rb-list">${s.rules.map(r => `<li>${escapeHtml(r)}</li>`).join('')}</ol>`;
    if (fees) fees.innerHTML = `
        <thead><tr><th>Event</th><th>Team</th><th>Entry fee</th><th>Prize pool</th></tr></thead>
        <tbody>${RULEBOOK.fees.map(f => `<tr><td class="strong">${escapeHtml(f.event)}</td><td class="num">${escapeHtml(f.team)}</td><td class="num">${escapeHtml(f.fee)}</td><td class="num">${escapeHtml(f.prize)}</td></tr>`).join('')}</tbody>`;
    if (typeof refreshIcons === 'function') refreshIcons();
}

document.addEventListener('DOMContentLoaded', renderRulebook);
