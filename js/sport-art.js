/**
 * Pictures for the sport cards (assets/sports/).
 * To change one, replace the file and keep the same name. artForSport() in js/data.js uses this list.
 * The first word that matches the sport's name wins, so keep the order.
 */
const SPORT_PICTURES = [
    [/girl.*cricket|cricket.*girl/, 'box-cricket-girls'],
    [/overarm/, 'overarm-cricket'],
    [/cricket/, 'box-cricket-boys'],
    [/foot ?volley/, 'footvolley'],
    [/football|soccer|futsal/, 'rink-football'],
    [/kabaddi/, 'kabaddi'],
    [/throw ?ball/, 'throwball'],
    [/volley/, 'volleyball'],
    [/badminton/, 'badminton'],
    [/tug/, 'tug-of-war'],
    [/chess/, 'chess'],
    [/table ?tennis/, 'table-tennis'],
    [/carrom/, 'carrom'],
    [/arm.?wrest/, 'arm-wrestling'],
    [/pickle/, 'pickleball'],
    [/hyrox/, 'hyrox'],
    [/dead ?lift/, 'deadlift']
];

function sceneForSport(sport) {
    const s = String(sport || '').toLowerCase();
    const hit = SPORT_PICTURES.find(p => p[0].test(s));
    return hit ? 'assets/sports/' + hit[1] + '.webp' : '';
}
