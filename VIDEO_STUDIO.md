# Convertor4U Video Studio

Open /studio/ on the Django app. Media files stay in the browser. Start with a script
(one shot per line), load an SRT, or import an episode JSON with duration in seconds,
ordered shots starting at zero, and captions as [start, end, text, optionalStyle].
Use the matching rendered MP4 for Blender episodes. The original builder and its
private media are not bundled. Use normal playback speed for authored timings.

The browser can add a soundtrack, replace shots with stills, adjust cuts, edit
captions, and export a real-time recording using the browser's available MP4 or
WebM encoding. Keep the tab visible. One continuous video and one additional audio
track are supported. Short media ends before longer timelines. To use audio length,
attach narration first and then build the script. For burned-in subtitles disable
Show captions. Clean mode removes studio title graphics.

Project JSON retains episode fields, including camera arrays and action data.
Reload the media separately. Changes to the underlying 3D animation require a
rebuild in the original Blender project. Only use trusted episodes for local builds.
The editor never runs uploaded scripts or sends input to an AI provider.

Run python manage.py test and node tests/studio.cjs. Check playback and recording
in a desktop browser before deploying. When using the static converter homepage,
re-export its HTML and route /studio/ and studio assets to Django.

## Templates

Start from one of 12 editable timelines in the gallery. Use template replaces the
current edit after confirmation. Look only keeps the current timing, format,
media and text while applying a new palette and motion background. Imported
footage replaces the background. Toggle shot titles and captions independently.

The 3D Blender card accepts a matching rendered video and episode JSON. It
does not execute Blender or include private examples in the Django deployment.
