#!/usr/bin/env ruby
# Fails if the built site references an asset that was not written to _site.
# Checks src/href/poster attributes in HTML and url() in HTML and CSS.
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

    # root-relative paths start at the site, others at the referencing file
    base = ref.start_with?('/') ? site : File.dirname(file)
    target = File.expand_path(URI.decode_www_form_component(ref.tr('+', "\0")).tr("\0", '+'), base)
    target = File.join(target, 'index.html') if File.directory?(target)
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
