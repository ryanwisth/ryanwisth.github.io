/* Case study captions come from the project pages. Numbers in the diagrams
   are example values unless the caption identifies a measured result. */
(function () {
  'use strict';

  function chapter(id, tab, title, copy, range, evidence, options = {}) {
    return { id, tab, title, copy, range, evidence, start: .14, note: 'Drag the highlighted handle. Drag elsewhere to turn.',
      outcome: () => '', ...options };
  }
  const phases = (start, middle, end) => value => value < .25 ? start : value < .87 ? middle : end;
  const books = window.researchChapters = window.researchChapters || {};

  books.grader = [
    chapter('overlay','Ink layers','Feedback floats above the original','Lift the feedback away from the tablet. The student’s strokes stay on their own layer. The link can add pen strokes and has no erase command.','Lift the feedback layer','Annotations are penned onto a separate AI Feedback layer.',{
      start:.62, outcome:phases('Original and feedback are aligned.','Only the red notes move.','Student ink is untouched. The original still reads x = 6.')}),
    chapter('batch','Grade on tap','Choose a page, a range, or the whole notebook','The tablet sends a copy of the pages you choose after you tap Grade. A fingerprint of student strokes stops repeat notes from piling up.','Run the selected review','Tested on the tablet with 24 pages at once.',{
      modes:['This page','6 pages','Whole notebook','Repeat unchanged'],modeStart:0,
      outcome:(v,k)=>v<.16?'Waiting for a tap. No pages are graded in the background.':k===3?'Unchanged student strokes match the fingerprint. No duplicate notes.':Math.floor([1,6,24][k]*v)+' pages through this review.'}),
    chapter('strokes','Copy the ink','Replay the pen strokes on the computer','Paths are copied off the tablet and redrawn in order. Follow the strokes of a plus sign into the copy the reviewer sees.','Trace the copied strokes','The tablet retains both original strokes.',{
      outcome:phases('The tablet retains the horizontal and vertical strokes.','The same pen paths are being replayed.','The copy now contains the same plus sign.')}),
    chapter('review','Second review','Send only doubtful work to a second reviewer','The fast reviewer handles clear pages. An uncertain result goes through a stronger model before any feedback is written.','Route the page','A stronger review costs more and runs only when needed.',{
      modes:['Clear page','Doubtful page'],modeStart:0,
      outcome:(v,k)=>v<.33?'The page goes to the fast reviewer first.':k?'Doubt sends this example to a second reviewer.':'The fast review clears the page.'}),
    chapter('checks','Check the math','Try two proposed solutions','Move a proposed note through the checks. Substituting a value into 3x + 2 must produce 14. A separate check keeps guesses about feelings off the page.','Send the proposed note','The examples are fictional. The grader checks every equation programmatically.',{
      modes:['x = 4','x = 5','“The student is lazy”'],modeStart:0,
      outcome:(v,k)=>v<.56?'The proposed note is on its way to the checker.':['3 × 4 + 2 = 14. The correction can be written.','3 × 5 + 2 = 17. Drop the incorrect correction.','The page shows the work. It cannot establish a motive.'][k]}),
    chapter('pen','Pen strokes','One stroke changes the meaning','Trace the line that turns a minus sign into an equals sign, or follow the pen as it lifts between the strokes of a 4. The renderer uses simple paths so symbols remain legible.','Trace the nib','The ink shown here illustrates the pen renderer.',{
      modes:['Equals sign','Digit 4'],modeStart:0,
      outcome:(v,k)=>v>.96?(k?'Two pen paths form the 4.':'The second line makes the equals sign clear.'):'The nib follows a path and lifts between marks.'}),
    chapter('fit','Fit the margin','Bring a note back to its answer box','Feedback came out too large on Letter-size worksheets. The error grew with distance from the origin, which pointed to the scale. A shared coordinate transform fixed reading and writing.','Align the red correction','Checked on the tablet after fixing the coordinate math.',{
      outcome:v=>v>.95?'The original stays put. The correction fits the answer box.':'The marks farther from the origin drift farther.'})
  ];

  books.phone = [
    chapter('sessions','Live sessions','Pick up a desktop session from the phone','The phone lists the sessions already on the Mac. A reply carries the selected session ID and continues with its history and settings.','Send the reply','One tested reply resumed the same chat and began answering in six seconds.',{
      start:.43,modes:['Build session','Tests session'],modeStart:0,
      outcome:(v,k)=>v>.88?'The reply reached the '+(k?'tests':'build')+' session. The other session stays as it was.':'Follow the reply to the selected session on the Mac.'}),
    chapter('stream','Live stream','Read the answer as the Mac writes it','The Mac watches Claude Code’s conversation records and sends each new line to the phone as it appears.','Advance the reply','The text was verified growing on the phone during a real run.',{
      modes:['Connected','Disconnected'],modeStart:0,
      outcome:(v,k)=>k?'The Mac keeps working while the phone is disconnected.':Math.floor(v*6)+' of 6 new lines have reached the phone.'}),
    chapter('handoff','One writer','Pass control through a single writer','The desktop releases a chat before the phone continues it. If the record has just changed, the reply waits. Reopening by session ID also works with the Mac locked.','Hand over the session','A recent change delays the write to keep one continuous record.',{
      modes:['Released','Just changed','Mac locked'],modeStart:0,
      outcome:(v,k)=>v>.7?(k===1?'The reply waits for a stable record.':'The same history reopens by session ID.'):'The phone is waiting for the desktop to release the session.'}),
    chapter('start','New work','Send a work setup to the Mac','Pick a model, thinking effort, and project folder from the phone. The Mac starts the work using its own files and tools.','Send the settings','New work started on the phone appeared in the desktop app’s session list.',{
      outcome:phases('Folder, model, and effort are set on the phone.','Each setting travels to the Mac.','The new session appears at the desk.')}),
    chapter('steer','Steer the task','Send a change at the next pause','A steer can wait until the task reaches its next pause. Stop interrupts the run. If a question arrives, choose an answer and let the task continue.','Advance the task','The timeline uses example pauses and answers.',{
      modes:['At next pause','Stop now','Answer a question'],modeStart:0,
      outcome:(v,k)=>k===2?(v>.65?'The answer is delivered to the same session.':'A question is waiting on the phone.'):v>(k===1?.25:.65)?'The session changes direction.':'The current work continues.'}),
    chapter('attachments','Details and files','Open a change and send an attachment','An activity line can expose the command and the exact lines that changed. Photos and other files go to the Mac. Generated images and videos return to the chat.','Open or transfer','These are example records and attachments.',{
      modes:['Open a change','Send photo','Receive clip'],modeStart:0,
      outcome:(v,k)=>v>.85?['The old and new lines separate.','The photo is in the Mac chat.','The generated clip arrives on the phone.'][k]:'Follow the item as it opens or travels.'}),
    chapter('access','Private access','Reach the Mac over the private network','The phone reaches the Mac over Tailscale. A separate set of checks turns away requests from other websites.','Follow one request','Five kinds of request were refused and retested after changes.',{
      modes:['Own phone','Refused requests'],modeStart:0,
      outcome:(v,k)=>v>.65?(k?'The checks refuse the requests.':'The reply can reach the private session.'):'Watch the request reach the access check.'}),
    chapter('alerts','Notifications','An alert can arrive with the app closed','The Mac can send either a completion alert or a question that needs an answer. The app can be closed when it arrives.','Deliver the alert','Alerts were verified in a browser and on iPhone.',{
      modes:['Question','Finished'],modeStart:0,
      outcome:(v,k)=>v>.85?(k?'The completion notice arrives.':'The notification asks for an answer.'):'The app is closed while the work continues.'}),
    chapter('choices','Build choices','Compare where the work runs','Cloud runs on a GitHub copy. Remote Control requires enabling individual Mac sessions. This build runs on the Mac and exposes its existing chats and tools.','Move between the three options','The feature snapshot recorded 12 tested, 1 awaiting a phone check, 2 unbuilt, and 1 impossible.',{
      outcome:v=>['Cloud uses a project copy.','Remote Control shows the enabled sessions.','Ryan’s client shows the existing Mac sessions.'][Math.round(v*2)]})
  ];

  books.family = [
    chapter('tree','Read the tree','Read time, branches, and closeness in 3D','Higher means a later birth year. Direction separates family branches. Distance from the chosen line shows closeness. Birth region is encoded in color.',k=>['Raise birth-year layers','Flatten birth-year layers','Separate the branch bearings','Spread nodes by lineage distance'][k],'The public demo uses 420 fictional people. This diagram zooms into an invented branch.',{
      start:.82,modes:['Birth year','Flattened','Branch angle','Lineage distance'],modeStart:.18,
      outcome:(v,k)=>['Birth year controls height. Birth-region colors stay attached to the nodes.',
        'The height cue disappears as the tree flattens.',
        'Nodes rotate into branches. Their birth-year heights stay fixed.',
        'Rings show how far a person is from the selected line. Their birth-year heights stay fixed.'][k]}),
    chapter('ancestry','Ancestry','Follow one person back through the family','Search for a person, then follow the parents and grandparents connected to them. Older relatives sit lower on the same birth-year axis.','Trace the selected ancestry','Names and events in the exhibit are fictional.',{
      modes:['Ada','Sam'],modeStart:0,outcome:(v,k)=>v>.8?(k?'Sam':'Ada')+' connects to two parents and the grandparents recorded on this branch.':'Follow the highlighted line back in time.'}),
    chapter('moves','Map the moves','Place the events on the map','Birth, marriage, and death come from the same records as the tree. If two events take place in the same town, they share a location.','Follow the recorded events','The real project uses place-name lookup. This route is invented.',{
      outcome:phases('The record starts at the birthplace.','The marriage adds a location.','Three events appear in two towns.')}),
    chapter('views','Linked views','Select once and update every view','The tree, map, ancestry, and charts draw from one set of records. Change a birthplace and the map, bars, and caption move together.','Move one birthplace','One data source drives each view and its caption.',{
      outcome:v=>v<.5?'East 3 · West 1.':'East 2 · West 2. Both totals come from the same records.'}),
    chapter('privacy','Share safely','Hide private details before sharing','Sharing mode removes names, dates, and places for living relatives from views and saved images. Turn it on for this fictional record.','Set the sharing veil','Privacy changes what the viewer and exports reveal.',{
      outcome:v=>v>.86?'The public view reads Living person. Dates and places are hidden.':'The fictional name, date, and place are visible.'}),
    chapter('flat','Accessible views','Keep the family relationships in a flat view','The same links survive without WebGL. The project also includes keyboard navigation, screen-reader text, print, and phone layouts.','Flatten the branch','The full flat demo is linked in the case study.',{
      outcome:v=>v>.94?'The same people and connections remain.':'The tree is moving toward its flat layout.'}),
    chapter('bundle','Pack one file','Check the data and pack an offline page','Data chunks are checked before assembly. An outdated chunk or a duplicate code name is refused. Matching inputs build the same page again.','Assemble the checked pieces','Two builds matched exactly. The sampled data check found zero problems.',{
      modes:['Matching chunks','Mismatched data','Duplicate name'],modeStart:0,
      outcome:(v,k)=>v>.8?(k===0?'One offline page of about 1 MB.':k===1?'A mismatched chunk stops the build.':'A repeated code name stops the build.'):'Stored chunks move toward the offline package.'})
  ];

  books.ledger = [
    chapter('report','Mark claims','Split a report into claims with stable IDs','Open the report into separate checkable statements. A revision changes the wording while the ID stays attached. Headings just group claims.','Separate the report','517 statements were checked in the first report.',{
      start:.64,modes:['Initial wording','Edit claim B'],modeStart:.14,
      outcome:(v,k)=>v>.7?(k?'Claim B changes wording and keeps its ID.':'Each statement has its own ID.'):'The report is still together.'}),
    chapter('priority','Priority','Move rechecks, edits, and risk into order','Rechecks come first, then changed statements. For untouched claims, priority is importance multiplied by weakness.','Build the review queue','The example scores show the rule. The tool reads the actual report.',{
      modes:['Higher risk for A','Higher risk for B'],modeStart:0,outcome:(v,k)=>v>.7?(k?'B':'A')+' has the higher score, after rechecks and changed claims.':'The scores determine where the claim cards go.'}),
    chapter('checklist','Validate a batch','Five pieces have to be present','Each entry needs the statement, what could make it wrong, the strongest case, evidence, and a verdict. A single incomplete entry stops the whole write.','Attempt the commit','The checklist is enforced in code rather than held in the conversation.',{
      modes:['Complete batch','Missing verdict','Missing evidence'],modeStart:0,
      outcome:(v,k)=>v<.62?'The batch is going through the checks.':k?'One empty socket stops the entire batch.':'Every required piece is present. The batch commits.'}),
    chapter('numbers','Recompute edits','Reproduce every new number','A corrected verdict requires a change to the report. New totals are recomputed before the corrected report and the log can commit. Try a proposed total of five or six.','Fit the counted result','Example arithmetic shows the condition the checker enforces.',{
      modes:['Proposed 5','Proposed 6'],modeStart:0,outcome:(v,k)=>v>.83?(k?'3 + 2 = 5. The extra slot means six fails.':'3 + 2 = 5. The count matches.'):''}),
    chapter('witness','Self-review','Route self-review to a person','If the model checks its own notes, the verdict is flagged for a person to verify. Correct format alone leaves evidence and judgment to the reviewer.','Send the verdict','The flag exposes self-review for a human judgment.',{
      modes:['Own notes','Another source'],modeStart:0,outcome:(v,k)=>v>.79?(k?'No self-review flag. The evidence still needs judgment.':'A person is asked to verify this verdict.'):''}),
    chapter('log','Keep the history','Keep the old verdict when something changes','A revision adds a record above the earlier verdict. Editing a claim later keeps the same ID and sends it back for review.','Add or requeue the record','The permanent log only grows.',{
      modes:['Append a revision','Recheck changed wording'],modeStart:0,
      outcome:(v,k)=>v>.8?(k?'The changed claim returns to the queue. The earlier verdict remains.':'Both verdicts remain visible.'):'Follow the new entry.'}),
    chapter('rates','When to stop','Decide when another review is worth the effort','The stop rule counts problems per first check. Late batches did most of the work and found fewer new problems. A person decides whether to continue.','Compare the two measured rates','29 batches. The last 20 accounted for 73% of the work.',{
      outcome:v=>v>.95?'27% early → 7% late. Only first checks enter the rate.':'The rate uses first checks as its denominator.'}),
    chapter('validation','Check the checker','Replay the audit and compare it by hand','The replay matched the hand review of drift on 546 log entries. A disposable Markdown report tested the rules end to end.','Align the two reviews','27 end-to-end checks passed. Judgment stays with the reviewer.',{
      outcome:v=>v>.88?'The replay and the manual findings align.':'Two independent readings of the same log.'})
  ];

  books.slot = [
    chapter('trade','Trade by radio','Trade between two emulators','Two handhelds exchange the same game data the cable carried. Each emulator was proven against itself before mixing.','Send the two game items','Cross-emulator trades reached 20 of 20 in the host-led Crystal tests.',{
      start:.48,modes:['Mixed emulators','Same emulator','Link absent'],modeStart:.12,
      outcome:(v,k)=>k===2?'Without a live link each item stays on its own handheld.':v>.90?'Both handhelds received the other item.':'Follow the two items over the link.'}),
    chapter('link-first','Link first','Connect before the game checks for a cable','Some games check for the link when multiplayer opens. Start the link before that moment so the game can detect it.','Advance past the cable check','The example shows the link-first rule.',{
      modes:['Link already made','Link arrives late'],modeStart:0,outcome:(v,k)=>v>.6?(k?'The game missed the link.':'The game detects the link as multiplayer opens.'):'Multiplayer has not checked yet.'}),
    chapter('host','Host timing','Let the host set the pace','The host leads a shared timeline. An adaptive wait holds late input for the next open frame. Both copies proceed forward without rewinding.','Advance the shared timeline','The measured comparison reached 98% of real-cable speed.',{
      modes:['On time','Late input'],modeStart:0,outcome:(v,k)=>k&&v>.36&&v<.72?'The frame holds while input arrives.':v>.72?'The press lands and both copies move forward.':'Follow the input toward the shared frame.'}),
    chapter('players','One cartridge','Play on four handhelds with one cartridge','The host sends a small download to guests. Afterwards each handheld runs all four local console states while button presses cross the radio link.','Distribute and play','20 of 20 four-player sessions stayed in sync by direct radio.',{
      outcome:phases('The cartridge stays with the host.','Guests receive the small download.','The same button press advances the matching racer on every device.')}),
    chapter('send','Send and resume','Send a whole game and keep completed blocks','Share Game sends the cartridge, label, and manual after the receiver accepts. A replaced save goes to the recycle bin. A dropped link can resume at the next retained block.','Advance the transfer','A 16 MB send took 2.8 s in testing. 13 of 13 sends passed after the resume fix.',{
      modes:['Reconnect','Stay offline'],modeStart:0,
      outcome:(v,k)=>v<.18?'The receiver must accept first.':v<.52?'Completed blocks accumulate on the receiver.':k?'The first four illustrated blocks stay stored.':v<.78?'The link returns and resumes from the retained blocks.':'The cartridge, label, and manual arrive.'}),
    chapter('palette','Screen and colors','Compare screens and keep each game’s palette','Game Boy, Color, and Advance target their original screens. Startup button combinations choose colors. A saved game setting restores the last palette when it opens.','Reveal the selected screen','Screen patterns use original geometric test art.',{
      modes:['Game Boy','Game Boy Color','Game Boy Advance'],modeStart:.12,
      outcome:(v,k)=>v>.86?'The game reopens with this palette.':['Monochrome display','Color display','Wider Advance display'][k]}),
    chapter('tv','TV and audio','Scale the pixels evenly and compare audio waits','A Game Boy image at 720p scales fivefold in both directions between black bars. AAC via Bluetooth reduced the delay added by Slot by about 60 ms.','Advance the comparison','TV output was still awaiting a real-TV check in the project notes.',{
      modes:['TV fit','Audio wait'],modeStart:0,
      outcome:(v,k)=>k?(v>.7?'Slot’s own contribution fell by about 60 ms.':'Compare the old and new paths.'):(1+4*v).toFixed(1)+'× on both axes. The shape stays square.'}),
    chapter('rig','Test rig','Compare the real handhelds while they play','A Mac installs builds, starts games, and presses buttons. Every handheld’s game state is compared about once a second. Only direct radio runs count.','Run the test fixture','About 59.6 fps on each device, with no lost message in the measured run.',{
      modes:['All agree','Example divergence','Router diagnosis'],modeStart:0,
      outcome:(v,k)=>v>.8?['All sampled states agree.','The differing state fails the run.','The router run is diagnostic only.'][k]:'Compare each local state at the same moment.'}),
    chapter('results','Results','Count what the newest build passed','The suite covers four-handheld racing with real presses, Crystal and Red trades, single-cartridge play, and sending a game. Hand testing also exposed issues the rig had missed.','Count the direct-radio tests','28 of 28 passed. Real saves were checked unchanged.',{
      outcome:v=>Math.round(28*v)+' of 28 checks counted.'})
  ];
})();
