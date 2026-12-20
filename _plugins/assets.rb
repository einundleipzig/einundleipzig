# Serves the folders below _assets/ as one namespace under /assets/, without
# fingerprinting: _assets/pages/index/header.jpg becomes /assets/index/header.jpg.
# Templates get the URL with {% asset index/header.jpg @path %}.
#
# _assets/pages and _assets/posts are large, so only files referenced by an
# asset tag or by a url("/assets/...") in _sass are copied. The other folders
# are copied completely, since fonts and CSV files are also reached by paths
# that are built in Sass and JavaScript.
module Jekyll
  module Assets
    ROOT = '_assets'.freeze
    EAGER = %w[fonts images js visualizations].freeze
    LAZY = %w[pages posts].freeze

    class Error < StandardError; end

    class File < Jekyll::StaticFile
      def initialize(site, folder, dir, name)
        super(site, site.source, ::File.join(ROOT, folder, dir), name)
        @out_dir = ::File.join('assets', dir)
      end

      def destination_rel_dir
        @out_dir
      end

      # Jekyll 4 derives the output path from the source path, not from destination_rel_dir.
      def destination(dest)
        @site.in_dest_dir(dest, destination_rel_dir, name)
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
