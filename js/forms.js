/**
 * AVAHAN 2027 · Registration through Google Forms
 * ------------------------------------------------
 * HOW TO ADD YOUR FORM LINK
 *  1. Open your Google Form and press "Send".
 *  2. Click the link icon (🔗). Untick "Shorten URL" and press "Copy".
 *  3. Paste the link between the quotes below, save this file and push.
 *
 * You can use ONE form for every sport (fill in "all"), or a separate form
 * for some sports (fill in that sport's line). A sport with no link of its
 * own uses the "all" form. If no link is filled in at all, the button
 * says "Opens soon".
 */
const REGISTRATION_FORMS = {
    // One form for every sport
    all: "https://docs.google.com/forms/d/e/1FAIpQLScQj-VfGDGeyjO_yfbccfq4ZqQ5q3C3dUT7zimBtbzDFCpu7w/viewform",

    // Optional: a separate form for a particular sport
    sports: {
        "tourn-box-cricket": "",
        "tourn-overarm-cricket": "",
        "tourn-rink-football": "",
        "tourn-kabaddi": "",
        "tourn-volleyball": "",
        "tourn-badminton": "",
        "tourn-tugofwar": "",
        "tourn-girls-cricket": "",
        "tourn-throwball": "",
        "tourn-athletics": "",
        "tourn-chess": "",
        "tourn-table-tennis": "",
        "tourn-carrom": "",
        "tourn-armwrestling": ""
    },

    // Optional, for the single shared form only: pre-select the sport for the student.
    // In Google Forms: ⋮ menu > "Get pre-filled link", pick any sport in the "Sport"
    // question, press "Get link" and copy it. In that link find the part that looks
    // like  entry.123456789=Box+Cricket  and paste only  entry.123456789  here.
    sportQuestionId: "entry.624671655"
};
