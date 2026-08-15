.PHONY: serve fetch-covers pages

serve:
	python3 -m http.server 8080

fetch-covers:
	node scripts/fetch-covers.mjs

pages:
	node scripts/prepare-pages.mjs
