<script setup lang="ts">
const { locale } = useI18n()
</script>

<template>
  <div class="portfolio">
    <a class="folio-skip" href="#folio-content">{{
      locale === 'zh' ? '跳至正文' : 'Skip to content'
    }}</a>
    <MainHeader class="folio-header" />
    <div id="folio-content" tabindex="-1">
      <slot />
    </div>
    <MainFooter />
  </div>
</template>

<style src="~/assets/css/portfolio.css"></style>
<style src="~/assets/css/folio-pages.css"></style>
