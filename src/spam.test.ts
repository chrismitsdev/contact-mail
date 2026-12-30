import {describe, expect, it} from 'vitest'
import {isSpamLike} from './spam'

describe('isSpamLike', () => {
  it.each([
    'We can boost your traffic with targeted visitors. Free trial!',
    'Struggling with low website leads? Our lead generation team can help.',
    'Hello, I noticed your site. Mind if I send you a proposal to grow your followers? Best regards, Tom',
    'Check https://a.example https://b.example https://c.example',
    'Great deals here: bit.ly/xyz',
    'Click here to see the results',
    // Machine-translated Greek pitch (christmas-lighthouse, 2026-12-14)
    'Χαίρετε, Όταν πιθανοί πελάτες κάνουν αναζήτηση στο Google ή ζητούν από το ChatGPT να τους προτείνει μια επιχείρηση που προσφέρει προϊόντα ή υπηρεσίες όπως τα δικά σας, εμφανίζεται η επιχείρησή σας ανάμεσα στα αποτελέσματα που βλέπουν; Στη Velveteen βοηθάμε τις επιχειρήσεις να βελτιώσουν την προβολή τους στο Google και στις πλατφόρμες τεχνητής νοημοσύνης, να προσεγγίσουν πιθανούς πελάτες και να μετατρέψουν αυτή την προβολή σε νέες επιχειρηματικές ευκαιρίες. Μάθετε πώς οι υπηρεσίες μας μπορούν να σας βοηθήσουν να προσελκύσετε περισσότερους πελάτες: Επισκεφθείτε την ιστοσελίδα μας: https://velveteen.us Ή επικοινωνήστε απευθείας μαζί μας μέσω WhatsApp: https://wa.me/13026000801 Με εκτίμηση, Duarte Braga Velveteen SaaS, LLC info@velveteen.us',
    // The same pitch without the "more customers" phrase: caught by signals
    'Χαίρετε, εμφανίζεται η επιχείρησή σας στο ChatGPT; Επισκεφθείτε την ιστοσελίδα μας. Με εκτίμηση, Duarte',
    'ΠΕΡΙΣΣΟΤΕΡΟΥΣ ΠΕΛΑΤΕΣ για την επιχείρηση!',
    'Hello, want your hotel recommended by ChatGPT? Chat on wa.me/123. Regards',
    // AI visibility pitch (magnus-bnb, 2026-12-24)
    "Hi, When customers ask AI for a business like yours, would you want to be the first name they find? If yes, reply YES and I'll send you more information. Also, a free test is available for new customers. Warm regards, Kaylene If you're not interested, reply \"unsubscribe\" and I'll take you off my list right away.",
    // The same pitch without the mailing-list wording: caught by signals
    'Hi, When customers ask AI for a business like yours, would you want to be the first name they find? I can send you more information. Warm regards, Kaylene',
    'Not interested? We will remove you from our mailing list.',
    // Backlink pitch (magnus-bnb, 2026-12-30)
    "Want to support your website's rankings? Our 750 Backlinks Package includes: • A mix of 11 link types, including Web 2.0, Edu, articles and guest posts • Weekly drip feed • 7-day turnaround • Full report in a Google Sheet All for $89. See the details: https://supersupportstaff.com/bk/?site=magnusbnb.com",
    // One pattern each
    'Want to support your website’s rankings?',
    'Our 750 Backlinks Package costs $89',
    'We offer affordable link-building for hotels',
    'See the details: https://pitch.example/bk/?ref=1&site=www.hotel.example',
    'Θέλετε να βελτιώσετε την κατάταξη της ιστοσελίδας σας;'
  ])('flags pitches: %s', (text) => {
    expect(isSpamLike(text)).toBe(true)
  })

  it.each([
    'Is breakfast service included? Do you offer parking?',
    'I found you on Instagram, is the apartment free 10-14 July for 2 adults?',
    'Hello, we would like to book for 4 people in August. Best regards, Maria',
    "Hello, I'm interested in booking the apartment for August. Kind regards, Maria",
    'Καλησπέρα, υπάρχει διαθεσιμότητα για το Σαββατοκύριακο;',
    'Can we pay by card? The listing on https://www.booking.com says cash only.',
    'Θα θέλαμε να κλείσουμε πάρτι γενεθλίων για 15 παιδιά, τι πακέτα προσφέρετε;',
    'Hello, I found you on Google, are you open on Sunday? Kind regards, Nikos',
    'Καλησπέρα, θα ήθελα να ρωτήσω αν είστε ανοιχτά την Κυριακή. Με εκτίμηση, Μαρία',
    'Καλημέρα σας, είμαστε εταιρεία και θέλουμε εκδήλωση για τους υπαλλήλους μας. Επικοινωνήστε μαζί μου στο 6971234567. Με εκτίμηση, Γιώργος',
    'Γεια σας, στην ιστοσελίδα σας είδα την τιμή, ισχύει και για παιδιά; Ευχαριστώ',
    'Χαίρετε, μπορώ να σας στείλω μήνυμα στο WhatsApp; Με φιλικούς χαιρετισμούς',
    'Υπάρχει προβολή ταινίας για παιδιά τα Χριστούγεννα;',
    'Καλησπέρα, θα έρθουμε με 4 άτομα, η τιμή ανά άτομο είναι 10€;',
    'Hi, is the room free on 3 May? If so, please reply yes and I will book. Regards, Anna',
    'Hello, I asked AI for a quiet place to stay and it suggested you. Can you let me know your prices? Regards, Tom',
    'Could you add me to the waiting list for August?',
    'Hello, I run a business like yours in Crete and would like to book two nights. Best regards, Eleni',
    'I subscribed to your newsletter, can you take me off the list?',
    'Your website says check-in is at 15:00, can we come earlier? What is your star ranking?',
    'The link on your website is broken, can you send me back the link for the building location?',
    'Is this your listing? https://www.booking.com/hotel/gr/example.en-gb.html?aid=304142&label=gen173&checkin=2027-05-03',
    'Καλησπέρα, ποια είναι η κατάταξη του ξενοδοχείου σας σε αστέρια; Στην ιστοσελίδα σας δεν το βρήκα.'
  ])('lets real enquiries through: %s', (text) => {
    expect(isSpamLike(text)).toBe(false)
  })
})
