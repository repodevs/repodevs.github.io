# me.repodevs.com

My personal page, built with Jekyll and GitHub Pages. It started from [Jekyll-Uno](https://github.com/joshgerdes/jekyll-uno).

---

### Updating content

| To change | Edit |
| --- | --- |
| Tools on `/uses/` and the home preview | `_data/uses.yml` |
| Jobs on the home page and `/cv/` | `_data/experience.yml` |
| Other parts of `/cv/` | `_data/cv.yml` |
| Posts | `_posts/`, with the time zone in the date: `2026-03-18 00:30:00 +0700` |

A post with `hidden: true` keeps its URL but is left out of the home page and the sitemap.
Save images as WebP, at most 1472 px wide, and give their size so the page does not jump while loading:
`![What it shows]({{ site.img_url }}/2026-03-18/1.webp){: width="1200" height="600"}`

Posts older than two years show a "steps may have changed" line. Add `evergreen: true` to a post that does not need it.

---

### Install and Test

1. Download or clone repo `git clone git@github.com:repodevs/repodevs.github.io.git`
2. Enter the folder: `cd repodevs.github.io/`
3. If you don't have bundler installed: `gem install bundler`
3. Install Ruby gems: `bundle install`
4. Start Jekyll server: `bundle exec jekyll serve --watch`

Access via: [http://localhost:4000/](http://localhost:4000/)

If you would like to run without using the `github-pages` gem, update your Gemfile to the following:

```
source 'https://rubygems.org'
gem 'jekyll-redirect-from'
gem 'jekyll-watch'
gem 'kramdown'
gem 'kramdown-parser-gfm'
```

---

### Copyright and license

It is under [the MIT license](/LICENSE).