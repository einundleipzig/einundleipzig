# Minimal replacement for jekyll-assets, which is unmaintained and breaks on
# Ruby 3. The folders below _assets/ are merged into one namespace and served
# from /assets/<path relative to its folder>, without fingerprinting:
#
#   _assets/images/logo.png          -> /assets/logo.png
#   _assets/pages/index/header.jpg   -> /assets/index/header.jpg
#
# Templates use {% asset index/header.jpg @path %} to get that URL (the
# argument may contain Liquid such as {{ page.image }}).
#
# _assets/pages and _assets/posts are large, so only files that are referenced
# are copied: by an asset tag, or by a url("/assets/...") in _sass. The other
# folders are small and are copied completely, because their files are also
# reached by plain paths (fonts from Sass, CSV files built in JavaScript).
module Jekyll
  module Assets
    ROOT = '_assets'.freeze
    EAGER = %w[fonts images js visualizations].freeze
    LAZY = %w[pages posts].freeze

    class Error < StandardError; end

    # Copies a file from _assets/<folder>/<dir>/<name> to assets/<dir>/<name>.
    class File < Jekyll::StaticFile
      def initialize(site, folder, dir, name)
        super(site, site.source, ::File.join(ROOT, folder, dir), name)
        @out_dir = ::File.join('assets', dir)
      end

      def destination_rel_dir
        @out_dir
      end
    end

    @registered = {}

    class << self
      def reset
        @registered = {}
      end

      def url(site, name)
        register(site, name)
        "#{site.config['baseurl']}/assets/#{name}"
      end

      # Adds the file with the given /assets/-relative name to the site.
      def register(site, name)
        folders = (EAGER + LAZY).select { |f| ::File.file?(source(site, f, name)) }
        raise Error, "asset not found: #{name}" if folders.empty?
        raise Error, "asset #{name} exists in several folders: #{folders.join(', ')}" if folders.size > 1

        add(site, folders.first, name)
      end

      def add(site, folder, name)
        return if @registered[name]

        @registered[name] = true
        site.static_files << File.new(site, folder, ::File.dirname(name).sub(%r{\A\.\z}, ''), ::File.basename(name))
      end

      def source(site, folder, name)
        site.in_source_dir(ROOT, folder, name)
      end
    end

    class Tag < Liquid::Tag
      def initialize(tag_name, markup, tokens)
        super
        @markup = markup.strip
      end

      def render(context)
        site = context.registers[:site]
        args = Liquid::Template.parse(@markup).render(context).strip
        name = args.sub(/\s+@path\z/, '')
        raise Error, "asset tag needs the form {% asset <name> @path %}, got: #{args}" if name == args || name.empty?

        Assets.url(site, name.sub(%r{\A/}, ''))
      rescue Error => e
        raise Error, "#{e.message} (in #{context['page']['path'] || context['page']['url']})"
      end
    end

    class Generator < Jekyll::Generator
      safe true
      priority :high

      def generate(site)
        Assets.reset
        EAGER.each do |folder|
          root = site.in_source_dir(ROOT, folder)
          Dir.glob(::File.join(root, '**', '*')).sort.each do |path|
            next unless ::File.file?(path) && !::File.basename(path).start_with?('.')

            Assets.add(site, folder, path.sub("#{root}/", ''))
          end
        end

        # files that are only referenced from stylesheets
        Dir.glob(site.in_source_dir('_sass', '**', '*.scss')).sort.each do |scss|
          ::File.read(scss).scan(%r{url\(\s*["']?/assets/([^"')?#]+)}) do |(name)|
            Assets.register(site, name)
          end
        end
      end
    end
  end
end

Liquid::Template.register_tag('asset', Jekyll::Assets::Tag)
