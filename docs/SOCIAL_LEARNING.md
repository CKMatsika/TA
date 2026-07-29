# Social Learning & Collaboration

Study groups, discussions, and peer mentoring form the social learning layer, enabling collaborative study and peer-to-peer support.

## Study Groups

Groups are the primary social unit, supporting:

| Feature | Description |
|---------|-------------|
| Public/Private | Public groups visible in directory, private by invite code |
| Moderation | Configurable moderation; moderators can review content |
| Capacity | Configurable max members (default 30) |
| Invite Codes | Optional unique invite code for private groups |
| Role-based | Members have roles: `member`, `moderator`, `mentor` |

### Group Membership
- Creator becomes first moderator
- Students can join/leave freely
- Unique constraint per (groupId, studentId)

## Group Discussions

Discussions provide asynchronous communication within groups:

| Feature | Description |
|---------|-------------|
| Threaded | Discussion topics with ordered messages |
| Pinning | Moderators can pin important discussions |
| Announcements | Special flag for official announcements |
| Moderation | Configurable pre/post moderation |

## Peer Mentoring

One-on-one mentoring sessions for targeted subject support:

### Session Lifecycle
1. **Scheduled** — Mentor and mentee agree on time
2. **Active** — Session in progress
3. **Completed** — Mentor marks as complete with notes
4. **Cancelled** — Session cancelled

### Rating
- Mentee rates session 1-5 after completion
- Ratings feed into mentor reputation

### Access Patterns
- Students can view sessions as both mentor and mentee
- Sessions are filtered per student for personalized dashboard
