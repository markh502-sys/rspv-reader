# rspv-reader

A speed reader (RSVP) for Claude's chat replies, used inside Claude's inline widgets.
Only the reader's code lives here: no reply text and no personal data.

Use inside a widget:

    <div id="rsvp"></div>
    <script type="text/plain" id="rsvp-text">...the reply in Markdown...</script>
    <script src="https://cdn.jsdelivr.net/gh/markh502-sys/rspv-reader@v3.0.0/reader.js"></script>

Each version is tagged (v3.0.0 and on) so a reply always loads the version it was made with.
