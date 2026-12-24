<script setup lang="ts">
const event = useRequestEvent()
if (event) setResponseStatus(event, 404)
</script>

<template><MainPageError /></template>
