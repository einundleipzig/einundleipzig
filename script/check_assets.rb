#!/usr/bin/env ruby
# Fails if the built site references an asset that was not written to _site.
# Checks /assets/ references in src/href/poster attributes and url() in HTML,
# and every url() in CSS (relative ones are resolved against the CSS file).
# Usage: ruby script/check_assets.rb [_site]
require 'uri'

site = File.expand_path(ARGV[0] || '_site')
abort "#{site} does not exist, build the site first" unless File.directory?(site)

REFERENCES = [
  /\b(?:src|href|poster)\s*=\s*["']([^"'#?]+)/i,
  /url\(\s*["']?([^"')#?]+)/i
].freeze

missing = Hash.new { |hash, key| hash[key] = [] }
checked = 0

Dir.glob(File.join(site, '**', '*.{html,css}')).sort.each do |file|
  File.read(file).scan(Regexp.union(REFERENCES)) do
    ref = Regexp.last_match.captures.compact.first.strip
    next if ref.empty? || ref =~ %r{\A(?:[a-z][a-z0-9+.-]*:|//|\{|<)}i

    # links to pages are not our business, only assets are
    next unless file.end_with?('.css') || ref.start_with?('/assets/')

    path = URI::DEFAULT_PARSER.unescape(ref)
    target = File.expand_path(path.start_with?('/') ? File.join(site, path) : File.join(File.dirname(file), path))
    checked += 1
    missing[ref] << file.sub("#{site}/", '') unless File.exist?(target)
  end
end

if missing.empty?
  puts "checked #{checked} references, all exist"
else
  warn "#{missing.size} referenced files are missing from #{site}:"
  missing.sort.each { |ref, files| warn "  #{ref}  (#{files.uniq.first(3).join(', ')})" }
  exit 1
end
