# Media

[Image](image/) is the default component in the Media family. It uses native image semantics and publishes the Web styling hook and React wrapper.

Image owns its [Studio configuration](image/studio/studio.json) and [React preview and usage](image/studio/react.tsx). Studio discovers them through the component manifest. Loading feedback for custom URLs belongs to the preview. Applications choose their own loading and recovery behavior.

Avatar and Icon remain separate owners linked through the Media and identity workspace.
