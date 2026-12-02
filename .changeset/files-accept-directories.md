---
'@oito2/ui-files': minor
---

`FileUploadController` takes `acceptDirectories`: dropped folders become items, without the type and size checks but counted toward `maxFiles`, and `FileUpload` lists them with a folder icon and their path ("Folder" on the web). `FileDropZone` takes `acceptDirectories` too, which only changes its title to "Drop files or folders here". `FileUpload` reads image previews only up to 20 MiB (`maxPreviewFileSize`) and shows the file icon for larger images. In Tauri a drop goes to the topmost element under the pointer (`elementFromPoint`), so a drop zone covered by a dialog no longer receives it.
