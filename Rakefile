task :setup do
  sh 'yarn install --frozen-lockfile'
end

desc 'Build the site into _site'
task build: :setup do
  sh 'bundle exec jekyll build'
end

desc 'Serve the site on http://localhost:4000'
task serve: :setup do
  sh 'bundle exec jekyll serve'
end
