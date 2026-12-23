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
    fees: [
        { event: 'Carrom Singles', team: '1', fee: '₹150', prize: '₹2,500' },
        { event: 'Carrom Doubles', team: '2', fee: '₹300', prize: '₹3,500' },
        { event: 'Chess', team: '1', fee: '₹150', prize: '₹2,500' },
        { event: 'Badminton', team: '1 / 2', fee: '₹200–350', prize: '₹3,000–3,500' },
        { event: 'Table Tennis', team: '1', fee: '₹150', prize: '₹2,500' }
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
            sport: 'Table Tennis', match: 'table tennis', tagline: 'Spin. Smash. Score.', tags: ['Singles', 'Best of 3', 'ITTF rules'],
            rules: [
                'Singles matches, best of 3 games.',
                'ITTF rules apply.',
                'Players report 30 minutes before the match.',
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
            sport: 'Rink Football', match: 'football', tagline: 'Small court, bigger passion.', tags: ['6 + 3 squad', 'On turf', '2 × 10 min'],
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
            sport: 'Arm Wrestling', match: 'arm wrestling', tagline: 'Pure strength.', tags: ['Individual'],
            rules: [
                'Rules and weight categories are announced by the event heads on the spot.',
                "The referee's decision is final."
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
