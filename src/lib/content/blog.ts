export const blogCategories = {
  birthday: {
    label: 'Birthdays',
    heading: 'Play and connection at birthdays',
    service: 'birthday-games',
    serviceLabel: 'Explore hosted birthday games',
  },
  corporate: {
    label: 'Corporate',
    heading: 'Team building and workplace challenges',
    service: 'corporate-games',
    serviceLabel: 'Explore corporate team building',
  },
} as const

export type BlogCategory = keyof typeof blogCategories

export type BlogCoverImage = { alt: string; preview: string } & (
  | { slot: string }
  | { src: string; medium: string }
)

export type BlogArticle = {
  slug: string
  category: BlogCategory
  title: string
  seoTitle: string
  description: string
  introduction: string
  cover: BlogCoverImage
  sections: {
    heading: string
    paragraphs: string[]
    source?: { label: string; href: string }
  }[]
  booking: string
}

export const blogPublishedDate = '2027-01-02'

export const blogArticles: BlogArticle[] = [
  {
    slug: 'active-play-at-kids-birthday-parties',
    category: 'birthday',
    title: 'Why Active Play Matters at Kids’ Birthday Parties',
    seoTitle: 'Active Play at Kids’ Birthday Parties',
    description:
      'See how hosted, screen-free birthday games make room for movement and suit the ages, energy levels and space at your party.',
    introduction:
      'Between school, travel and a busy week, chances to move together can be easy to miss. A birthday is one afternoon when children already have a room full of friends. Hosted active play gives them something enjoyable to do with that time, whether the party is in an Ahmedabad clubhouse, a garden or a banquet hall.',
    cover: {
      slot: 'birthday-games-gallery-3',
      preview: '/blog-images/active-play-480.webp',
      alt: 'Families gathering for an outdoor Game Hour birthday celebration',
    },
    sections: [
      {
        heading: 'Why give children a chance to move at a birthday?',
        paragraphs: [
          'Movement can be part of what makes a party feel like a celebration. Children get to take part with friends, use their energy and switch between more active and quieter moments.',
          'The World Health Organization links regular physical activity in children and adolescents with better fitness and bone health. The value of a party is simpler and more immediate. It makes room for a bit of enjoyable movement in the middle of a social afternoon.',
        ],
        source: {
          label: 'WHO guidance on physical activity',
          href: 'https://www.who.int/news-room/fact-sheets/detail/physical-activity',
        },
      },
      {
        heading: 'How much space do you need for active birthday play?',
        paragraphs: [
          'The space helps decide how energetic a session can be. Open lawns can suit larger movement, while an indoor room may be better suited to active play with less travel around the room.',
          'When talking with a host, describe the space that will actually be free after tables, chairs and decorations are in. A video or a few photos of the layout can be more useful than the venue’s total capacity. For an outdoor party, ask how the plan can change if the weather moves everyone indoors.',
        ],
      },
      {
        heading: 'What makes the active part enjoyable for more guests?',
        paragraphs: [
          'A steady pace and choices about how to participate make the session easier to join. Share the age mix and any access needs with the host so the more active moments can alternate with quieter ones.',
          'Think of a good session as one children want to stay involved in. Some guests want to move often, others are happier with brief bursts of activity. A host can plan around both and leave enough room in the schedule for food, cake and time with friends.',
        ],
      },
    ],
    booking:
      'Tell The Game Hour about your venue and guest list. We’ll suggest a hosted birthday session with a level of activity that fits the space and the children coming.',
  },
  {
    slug: 'group-play-helps-kids-connect',
    category: 'birthday',
    title: 'How Group Play Helps Kids Connect at Birthdays',
    seoTitle: 'How Group Play Helps Kids Connect',
    description:
      'Learn how shared play gives children from different friend groups a natural way to meet, communicate and feel included at a birthday party.',
    introduction:
      'A birthday can bring school friends, cousins and neighbours into the same room. When children arrive in familiar groups, the first conversation across those groups can be awkward. Shared play gives a child a reason to approach someone new and a topic they already have in common.',
    cover: {
      slot: 'birthday-games-gallery-1',
      preview: '/blog-images/kids-connect-480.webp',
      alt: 'Children playing together at an indoor Game Hour birthday party',
    },
    sections: [
      {
        heading: 'Why does play make meeting someone easier?',
        paragraphs: [
          'A shared activity shifts attention to something the children are doing together. An invitation to participate can feel easier to respond to than an open-ended request to introduce yourself.',
          'The American Academy of Pediatrics describes play with peers as an opportunity to practise social skills. At a birthday, that can look like taking turns, inviting someone into the group or noticing an idea a new friend has contributed. These are small exchanges that make the room feel friendlier.',
        ],
        source: {
          label: 'American Academy of Pediatrics on play and social connection',
          href: 'https://www.healthychildren.org/English/family-life/power-of-play/Pages/the-power-of-play-how-fun-and-games-help-children-thrive.aspx',
        },
      },
      {
        heading: 'How can a host help different friend groups mix?',
        paragraphs: [
          'A host can learn which guests already know each other and offer ways for those circles to overlap. Familiar faces can help a child settle in, and shared moments later in the party make it easier to meet someone else.',
          'Tell the host if most guests are classmates, if cousins are coming from out of town or if some children will arrive after the party starts. That brief helps the host keep introductions warm and make space for guests who need longer to settle in.',
        ],
      },
      {
        heading: 'How can you tell if guests are feeling more connected?',
        paragraphs: [
          'Look for small signs such as a child cheering for someone they just met or choosing to sit beside them at cake time. A party gives children a chance to share a positive moment, and they can take it at their own pace.',
          'Make room for chatting and free time after the hosted session. When you ask the birthday child about the day later, try asking who surprised them or who made them laugh. The answer may tell you more than how loudly the room cheered.',
        ],
      },
    ],
    booking:
      'Tell The Game Hour who’s coming and which groups will be meeting for the first time. We’ll plan the hosted session with those social dynamics in mind.',
  },
  {
    slug: 'inclusive-birthday-party-mixed-ages',
    category: 'birthday',
    title: 'How to Plan an Inclusive Birthday for Mixed Ages',
    seoTitle: 'Inclusive Birthdays for Mixed Ages',
    description:
      'Make a mixed-age birthday more welcoming by planning for different confidence levels, access needs and ways children like to join in.',
    introduction:
      'At a family birthday, preschoolers, older cousins and teens can all be part of the same guest list. Some children want a turn straight away. Others like to watch or stay with someone familiar first. An inclusive birthday makes room for those different starting points so more guests can share in the celebration.',
    cover: {
      src: '/blog-images/inclusive-birthday.webp',
      preview: '/blog-images/inclusive-birthday-480.webp',
      medium: '/blog-images/inclusive-birthday-800.webp',
      alt: 'Illustration of a child being welcomed into a mixed-age birthday group',
    },
    sections: [
      {
        heading: 'What helps quieter or younger children join in?',
        paragraphs: [
          'Make participation an invitation and let children decide when they’re ready. Seeing what is happening first or staying near a familiar guest can make joining less intimidating.',
          'UNICEF describes accessible and supportive environments as important to children’s opportunities to play. At a party, ask families privately what would make participation more comfortable. Tell the host ahead of time so they can respect those preferences without singling anyone out.',
        ],
        source: {
          label: 'UNICEF on making play accessible',
          href: 'https://www.unicef.org/blog/every-child-safe-spaces-play-live-and-learn',
        },
      },
      {
        heading: 'Should mixed-age birthday guests do everything together?',
        paragraphs: [
          'A mix of shared moments and activities suited to different ages gives the party more flexibility. The birthday child still gets to celebrate with everyone, and guests have chances to participate at a level that suits them.',
          'If there’s a wide age gap, discuss it with your host before the party. Share which friends the birthday child wants most to play alongside and how many younger siblings are coming. Those details help the host plan the balance between whole-group time and time with similar-age guests.',
        ],
      },
      {
        heading: 'What should you tell a host about your guests and venue?',
        paragraphs: [
          'Share the age range, the usable space and any access or sensory preferences that families have chosen to share. Also mention where a guest could take a quieter break and rejoin later.',
          'A home or clubhouse can feel very different once the guests and furniture are in place. Talk through seating, arrival times and the space around the cake table. A clear brief helps the host offer sensible options while keeping the celebration relaxed.',
        ],
      },
    ],
    booking:
      'Planning for cousins, classmates and siblings together? The Game Hour can shape a hosted session around the ages, preferences and space at your birthday.',
  },
  {
    slug: 'team-building-for-better-teamwork',
    category: 'corporate',
    title: 'How Team Building Can Improve Teamwork',
    seoTitle: 'Team Building for Better Teamwork',
    description:
      'Use a corporate team-building session to surface everyday coordination problems, then turn what you notice into a change the team can try at work.',
    introduction:
      'A capable team can still struggle when work passes between people. Sales has the customer context, operations has the capacity picture, and both are working against a deadline. A hosted team-building session gives colleagues a shared experience they can use to talk about how they exchange information and make decisions.',
    cover: {
      slot: 'corporate-games-slider-1',
      preview: '/blog-images/teamwork-480.webp',
      alt: 'Game Hour facilitators with a group at an indoor corporate team event',
    },
    sections: [
      {
        heading: 'What teamwork problems can a session help people notice?',
        paragraphs: [
          'A shared activity can make everyday patterns easier to talk about. People may notice who has useful information, whether it reaches the rest of the group and how they respond when their first plan changes.',
          'A review of controlled studies found benefits from structured teamwork training across several settings. A hosted event serves a different purpose. It can give colleagues concrete moments to reflect on, and a team can carry that conversation into its next project.',
        ],
        source: {
          label: 'PLOS ONE review of teamwork training',
          href: 'https://journals.plos.org/plosone/article?id=10.1371/journal.pone.0169604',
        },
      },
      {
        heading: 'How can teams get more value from working across departments?',
        paragraphs: [
          'Bring people who depend on each other at work into the same session. Give the organiser a specific friction point to listen for, such as unclear handoffs or late changes that reach one department before another.',
          'For example, think of a customer promise made before the delivery team can confirm capacity. The useful discussion is who should speak to whom, what each person needs to know and when a decision becomes final. That is a more practical starting point than a general request for better communication.',
        ],
      },
      {
        heading: 'What should happen when the team gets back to work?',
        paragraphs: [
          'Agree on one small change and choose someone to own it. A shared handoff note, a clearer decision owner or an earlier check-in can give people something concrete to try.',
          'At the next meeting, ask whether the change made work easier and where it got in the way. The team-building event gives the group a shared reference point. The follow-up is where the group can decide which habits are worth keeping.',
        ],
      },
    ],
    booking:
      'For a team-building day in Ahmedabad or elsewhere in Gujarat, tell The Game Hour which departments are coming and where coordination is hard. We’ll help shape a hosted session for that group.',
  },
  {
    slug: 'team-building-for-managers-and-teams',
    category: 'corporate',
    title: 'How Team Building Can Help Managers and Teams Align',
    seoTitle: 'Team Building for Managers and Teams',
    description:
      'See how hosted team building can open a two-way conversation about priorities, decision ownership and when employees should raise blockers.',
    introduction:
      'A lead can leave a meeting confident that the priorities are clear, while the people doing the work leave with different ideas of what comes first. When that happens repeatedly, an offsite can offer a shared starting point for talking about instructions, feedback and what to do when the plan changes.',
    cover: {
      src: '/blog-images/managers-and-teams.webp',
      preview: '/blog-images/managers-and-teams-480.webp',
      medium: '/blog-images/managers-and-teams-800.webp',
      alt: 'Illustration of a manager and coworkers listening to each other at the same table',
    },
    sections: [
      {
        heading: 'Why do managers and teams get out of sync?',
        paragraphs: [
          'Alignment can slip when leads explain the goal but leave decisions, trade-offs or definitions of success implicit. People then fill in the gaps using what makes sense from their own roles.',
          'In Google’s research on its own teams, structure and clarity included understanding roles, goals and how work is carried out. After an offsite, a lead can revisit those basics with a live project and ask each person what still feels open to interpretation.',
        ],
        source: {
          label: 'Google re:Work on team effectiveness',
          href: 'https://rework.withgoogle.com/intl/en/guides/understand-team-effectiveness/',
        },
      },
      {
        heading: 'What can a shared session show a team lead?',
        paragraphs: [
          'A hosted session gives managers a chance to hear colleagues explain their decisions in a different setting. The team can notice which explanations made things clearer and when people felt comfortable asking a question.',
          'Ask leads to participate with the team and invite employees to share what they noticed first. Keep the conversation about what helped the group. Treat employee feedback as input to improve the way the team works, with room for people to speak privately afterward.',
        ],
      },
      {
        heading: 'How do you turn the conversation into clearer direction?',
        paragraphs: [
          'Choose one upcoming priority and write down who owns it, what a good outcome looks like and when the team should raise a blocker. Give everyone a chance to check that their understanding matches.',
          'Review the agreement at the next check-in. Ask whether people could make the decisions they needed to and whether the lead had enough information to help. Revise the agreement together where real work exposed a gap.',
        ],
      },
    ],
    booking:
      'Bring your team leads and tell us what tends to get lost between planning and execution. The Game Hour can plan a hosted team session around that coordination challenge.',
  },
  {
    slug: 'team-building-and-employee-morale',
    category: 'corporate',
    title: 'Can Team Building Help When Employee Morale Is Low?',
    seoTitle: 'Team Building and Employee Morale',
    description:
      'Understand when a team event can help morale, how to address what’s holding employees back, and how to follow up when targets keep slipping.',
    introduction:
      'When a team misses targets repeatedly, another push for energy can land badly. People may be discouraged, unclear about priorities or working with constraints they’ve already raised. A well-timed team event can create space for the group to reconnect, especially when leaders are ready to follow it with practical changes.',
    cover: {
      slot: 'corporate-games-slider-3',
      preview: '/blog-images/team-morale-480.webp',
      alt: 'A group celebrating together at an outdoor Game Hour corporate event',
    },
    sections: [
      {
        heading: 'What should you check first when the team keeps missing targets?',
        paragraphs: [
          'Start by asking what makes the target hard to reach. Look at how the work is assigned, whether priorities keep changing and whether people have the time, tools and decisions they need.',
          'CIPD’s evidence review looks at several drivers of employee engagement and its relationship with performance. For your own team, it helps to separate what people feel from the constraints they face. A delayed approval or a target that no longer fits demand deserves a concrete response.',
        ],
        source: {
          label: 'CIPD evidence review on employee engagement',
          href: 'https://www.cipd.org/en/knowledge/evidence-reviews/evidence-engagement/',
        },
      },
      {
        heading: 'When can a team-building event help morale?',
        paragraphs: [
          'A hosted team event can give people a break from deadline pressure and a chance to enjoy doing something together. It works best as part of a sincere effort to listen, including room for people to participate in ways that feel comfortable.',
          'Be clear about the purpose when you invite people. You might want to thank a team after a demanding period or give colleagues who rarely meet a chance to connect. Keep the event separate from individual performance reviews so people can take part without wondering how they’re being assessed.',
        ],
      },
      {
        heading: 'What follow-up is worth doing after the event?',
        paragraphs: [
          'Pick one blocker the team has identified and tell them what will happen next. Give that action an owner and a date, then explain any constraint that needs longer to address.',
          'Check in after your next work cycle. Ask whether the blocker changed and whether people know where to get help. Track the relevant work measure alongside that feedback so you can see what the team’s changes are doing over time.',
        ],
      },
    ],
    booking:
      'If your team could use time together away from its usual work, tell The Game Hour what the group needs from the day. We’ll help you plan a hosted session that fits.',
  },
]
